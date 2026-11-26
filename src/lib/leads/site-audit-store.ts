/** Persistencia de la revisión «web vieja»: observaciones + score. La usan la ficha del lead y el piloto automático. */
import type { Db } from "@/lib/supabase/db";
import { latestOldSiteScores, observationsFromAudit } from "./observations";
import { computeScore, webSignalsFrom, type ScoreInput } from "./score";
import type { SiteAudit } from "./site-audit";

export type AuditableLead = Omit<ScoreInput, "web" | "old_site_score"> & { id: string };

/** Último puntaje «web vieja» verificado de cada lead pedido. */
export async function fetchOldSiteScores(db: Db, leadIds: readonly string[]): Promise<Map<string, number>> {
  if (!leadIds.length) return new Map();
  const { data } = await db
    .from("observations")
    .select("lead_id,signal_code,value_num,confidence,observed_at")
    .eq("signal_code", "old_site_score")
    .in("lead_id", [...leadIds])
    .order("observed_at", { ascending: false })
    .limit(Math.max(50, leadIds.length * 5));
  return latestOldSiteScores(data);
}

/**
 * Guarda la revisión como observaciones y recalcula el score con la última señal de la web
 * (lead_research) y el puntaje nuevo. Una revisión con error no deja datos ni toca el score.
 */
export async function saveSiteAudit(db: Db, lead: AuditableLead, audit: SiteAudit): Promise<{ score: number | null; observations: number; error?: string }> {
  const rows = observationsFromAudit(lead.id, audit);
  if (!rows.length) return { score: null, observations: 0, error: audit.error ?? "sin datos" };
  const { error } = await db.from("observations").insert(rows);
  if (error) return { score: null, observations: 0, error: error.message };
  const { data: research } = await db
    .from("lead_research")
    .select("data")
    .eq("lead_id", lead.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const score = computeScore({ ...lead, web: webSignalsFrom(research?.data), old_site_score: audit.score });
  const upd = await db.from("leads").update({ score }).eq("id", lead.id);
  return { score, observations: rows.length, ...(upd.error ? { error: upd.error.message } : {}) };
}
