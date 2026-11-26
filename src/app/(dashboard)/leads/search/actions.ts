"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { toLeadInput } from "@/lib/leads/input";
import { MAX_RESULTS, searchOsm, type Candidate } from "@/lib/leads/osm";
import { computeScore } from "@/lib/leads/score";

export type SearchState = {
  error?: string;
  summary?: string;
  results?: (Candidate & { exists: boolean })[];
} | null;

const UNIQUE_VIOLATION = "23505";

export async function searchLeads(_prev: SearchState, form: FormData): Promise<SearchState> {
  const { supabase } = await requireAdmin();
  const found = await searchOsm(
    String(form.get("category") ?? ""),
    String(form.get("city") ?? ""),
    String(form.get("province") ?? "") || null,
  );
  if (!Array.isArray(found)) return { error: found.error };
  const onlyNoWeb = form.get("sin_web") === "on";
  const list = found.filter((c) => !onlyNoWeb || !c.has_website);
  if (!list.length) return { error: "Sin resultados. Probá otra ciudad o sacá el filtro «solo sin web»." };

  const { data: existing } = await supabase
    .from("leads")
    .select("business_name,address")
    .in("business_name", list.map((c) => c.business_name));
  const have = new Set((existing ?? []).map((l) => `${l.business_name}|${l.address ?? ""}`.toLowerCase()));
  return {
    summary: `${list.length} encontrados${list.length >= MAX_RESULTS ? " (máximo)" : ""}.`,
    results: list.map((c) => ({ ...c, exists: have.has(`${c.business_name}|${c.address ?? ""}`.toLowerCase()) })),
  };
}

export type ImportState = { error?: string; summary?: string } | null;

export async function importFound(_prev: ImportState, form: FormData): Promise<ImportState> {
  const picked = form.getAll("pick").map(String).slice(0, MAX_RESULTS);
  if (!picked.length) return { error: "Marcá al menos un negocio." };
  const { supabase, user } = await requireAdmin();
  let created = 0;
  let duplicated = 0;
  let rejected = 0;
  for (const raw of picked) {
    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch {
      rejected++;
      continue;
    }
    const r = toLeadInput((data ?? {}) as Record<string, unknown>);
    if ("error" in r) {
      rejected++;
      continue;
    }
    const { error } = await supabase
      .from("leads")
      .insert({ ...r.lead, score: computeScore(r.lead), source: "osm" })
      .select("id")
      .single();
    if (error?.code === UNIQUE_VIOLATION) duplicated++;
    else if (error) rejected++;
    else created++;
  }
  await supabase.from("audit_events").insert({
    actor_id: user.id,
    action: "lead.imported",
    entity_type: "lead",
    entity_id: null,
    metadata: { source: "osm", created, duplicated, rejected },
  });
  revalidatePath("/leads");
  return { summary: `${created} creados, ${duplicated} repetidos, ${rejected} con problemas.` };
}
