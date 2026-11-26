/**
 * Paso «descubrir» del piloto automático: busca en OSM, deduplica, puntúa y guarda leads nuevos.
 * Solo prepara datos: no genera demos ni mensajes ni envía nada. Corre con service_role (cron).
 */
import type { Db } from "@/lib/supabase/db";
import { searchOsm, type Candidate } from "@/lib/leads/osm";
import { computeScore } from "@/lib/leads/score";

export type Campaign = {
  id: string;
  category: string; // id de OSM_CATEGORIES
  city: string;
  /** ISO 3166-2 (ej. AR-X). Sin provincia se busca la ciudad en todo el país. */
  province_code?: string | null;
  country_code: string;
  daily_new_leads: number;
  min_score: number;
};

export type DiscoverResult = {
  status: "ok" | "partial" | "failed";
  found: number;
  inserted: number;
  error?: string;
};

type Search = (categoryId: string, city: string, provinceCode?: string | null) => Promise<Candidate[] | { error: string }>;

const UNIQUE_VIOLATION = "23505";

/** Candidatos que ya existen (por osm_id) se descartan; el resto se ordena por score y se recorta al tope diario. */
export function pickNew(
  found: Candidate[],
  known: ReadonlySet<string>,
  minScore: number,
  limit: number,
): (Candidate & { score: number })[] {
  return found
    .filter((c) => !known.has(c.osm_id))
    .map((c) => ({ ...c, score: computeScore(c) }))
    .filter((c) => c.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/** Busca y guarda leads nuevos. La corrida (candado y registro) la maneja el orquestador. */
export async function discover(db: Db, campaign: Campaign, search: Search = searchOsm): Promise<DiscoverResult> {
  const fail = (found: number, error: string): DiscoverResult => ({ status: "failed", found, inserted: 0, error });
  try {
    const found = await search(campaign.category, campaign.city, campaign.province_code ?? null);
    if (!Array.isArray(found)) return fail(0, found.error);

    const { data: existing, error: readError } = await db
      .from("leads")
      .select("osm_id")
      .eq("country_code", campaign.country_code)
      .in("osm_id", found.map((c) => c.osm_id));
    if (readError) return fail(found.length, readError.message);

    const known = new Set((existing ?? []).map((l) => l.osm_id).filter((v): v is string => !!v));
    const fresh = pickNew(found, known, campaign.min_score, campaign.daily_new_leads);

    let inserted = 0;
    let failed = 0;
    for (const { osm_id, score, ...lead } of fresh) {
      const { error } = await db.from("leads").insert({
        ...lead,
        osm_id,
        score,
        source: "osm",
        country_code: campaign.country_code,
        campaign_id: campaign.id,
      });
      if (!error) inserted++;
      else if (error.code !== UNIQUE_VIOLATION) failed++;
    }
    return {
      status: failed ? "partial" : "ok",
      found: found.length,
      inserted,
      error: failed ? `${failed} leads no se pudieron guardar.` : undefined,
    };
  } catch (e) {
    return fail(0, e instanceof Error ? e.message : "Error inesperado.");
  }
}
