"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import {
  MAX_CSV_BYTES,
  csvToRecords,
  parseCsv,
  toLeadInput,
  type LeadInput,
} from "@/lib/leads/input";
import { computeScore } from "@/lib/leads/score";

export type AddLeadState = { error?: string; summary?: string; problems?: string[] } | null;

const UNIQUE_VIOLATION = "23505";

export async function addLead(_prev: AddLeadState, form: FormData): Promise<AddLeadState> {
  const parsed = toLeadInput(Object.fromEntries(form));
  if ("error" in parsed) return { error: parsed.error };
  const { supabase, user } = await requireAdmin();
  const { data, error } = await supabase
    .from("leads")
    .insert({ ...parsed.lead, score: computeScore(parsed.lead), source: "manual" })
    .select("id")
    .single();
  if (error?.code === UNIQUE_VIOLATION) return { error: "Ya existe un prospecto con esa web." };
  if (error || !data) return { error: "No se pudo guardar el prospecto." };
  await supabase.from("audit_events").insert({
    actor_id: user.id,
    action: "lead.created",
    entity_type: "lead",
    entity_id: data.id,
    metadata: { source: "manual" },
  });
  revalidatePath("/leads");
  redirect(`/leads/${data.id}`);
}

export async function importLeads(_prev: AddLeadState, form: FormData): Promise<AddLeadState> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Elegí un archivo CSV." };
  if (file.size > MAX_CSV_BYTES) return { error: "El archivo es muy grande (máximo 200 KB)." };
  const mapped = csvToRecords(parseCsv(await file.text()));
  if ("error" in mapped) return { error: mapped.error };

  const problems: string[] = [];
  const valid: LeadInput[] = [];
  mapped.records.forEach((rec, i) => {
    const r = toLeadInput(rec);
    if ("error" in r) problems.push(`Fila ${i + 2}: ${r.error}`);
    else valid.push(r.lead);
  });
  if (!valid.length) return { error: "Ninguna fila es válida.", problems: problems.slice(0, 10) };

  const { supabase, user } = await requireAdmin();
  // Una por una: una web repetida no tiene que frenar al resto.
  let created = 0;
  let duplicated = 0;
  for (const lead of valid) {
    const { data, error } = await supabase
      .from("leads")
      .insert({ ...lead, score: computeScore(lead), source: "csv" })
      .select("id")
      .single();
    if (error?.code === UNIQUE_VIOLATION) duplicated++;
    else if (error || !data) problems.push(`${lead.business_name}: no se pudo guardar.`);
    else created++;
  }
  await supabase.from("audit_events").insert({
    actor_id: user.id,
    action: "lead.imported",
    entity_type: "lead",
    entity_id: null,
    metadata: { created, duplicated, rejected: problems.length },
  });
  revalidatePath("/leads");
  return {
    summary: `${created} creados, ${duplicated} repetidos, ${problems.length} con problemas.`,
    problems: problems.slice(0, 10),
  };
}
