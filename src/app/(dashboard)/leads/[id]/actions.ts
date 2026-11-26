"use server";

import { refresh, revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { isLeadStatus } from "@/lib/leads/status";
import { toLeadInput } from "@/lib/leads/input";
import type { WebProfile } from "@/lib/leads/profile";
import { parseReply } from "@/lib/leads/reply";
import { profileWebsite } from "@/lib/leads/profile";
import { observationsFromProfile } from "@/lib/leads/observations";
import { computeScore, webSignalsFrom } from "@/lib/leads/score";
import { auditSite } from "@/lib/leads/site-audit";
import { fetchOldSiteScores, saveSiteAudit } from "@/lib/leads/site-audit-store";
import { classifyWebsite } from "@/lib/leads/website";
import { contactHash } from "@/lib/outreach/message";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function updateLeadStatus(leadId: string, formData: FormData) {
  const status = String(formData.get("status") ?? "");
  if (!isLeadStatus(status)) return;
  const { supabase, user } = await requireAdmin();
  const { error } = await supabase
    .from("leads")
    .update({ status })
    .eq("id", leadId);
  if (error) return;
  await supabase.from("audit_events").insert({
    actor_id: user.id,
    action: "lead.status_changed",
    entity_type: "lead",
    entity_id: leadId,
    metadata: { status },
  });
  revalidatePath(`/leads/${leadId}`);
  revalidatePath("/leads");
}

/** Edita los datos del prospecto. Recalcula el score con la última señal verificada de su web. */
export async function updateLead(leadId: string, _prev: LeadActionState, form: FormData): Promise<LeadActionState> {
  if (!UUID.test(leadId)) return { error: "Datos inválidos." };
  const parsed = toLeadInput(Object.fromEntries(form));
  if ("error" in parsed) return { error: parsed.error };
  const { supabase, user } = await requireAdmin();
  const { data: research } = await supabase
    .from("lead_research")
    .select("data")
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const old = await fetchOldSiteScores(supabase, [leadId]);
  const score = computeScore({
    ...parsed.lead,
    web: webSignalsFrom(research?.data as WebProfile | undefined),
    old_site_score: old.get(leadId) ?? null,
  });
  const { error } = await supabase.from("leads").update({ ...parsed.lead, score }).eq("id", leadId);
  if (error?.code === "23505") return { error: "Ya existe otro prospecto con esa web." };
  if (error) return { error: "No se pudo guardar." };
  await supabase.from("audit_events").insert({
    actor_id: user.id,
    action: "lead.edited",
    entity_type: "lead",
    entity_id: leadId,
    metadata: {},
  });
  revalidatePath(`/leads/${leadId}`);
  revalidatePath("/leads");
  return { ok: "Guardado." };
}

/** Registra (o quita) la reunión con el prospecto; alimenta la etapa «Reunión» del embudo. */
export async function setMeeting(leadId: string, held: boolean) {
  if (!UUID.test(leadId)) return;
  const { supabase, user } = await requireAdmin();
  const { error } = await supabase
    .from("leads")
    .update({ meeting_at: held ? new Date().toISOString() : null })
    .eq("id", leadId);
  if (error) return;
  await supabase.from("audit_events").insert({
    actor_id: user.id,
    action: held ? "lead.meeting_set" : "lead.meeting_cleared",
    entity_type: "lead",
    entity_id: leadId,
    metadata: {},
  });
  revalidatePath(`/leads/${leadId}`);
  revalidatePath("/metricas");
}

export type LeadActionState = { error?: string; ok?: string } | null;

type Admin = Awaited<ReturnType<typeof requireAdmin>>;

/** Guarda los contactos del lead (hasheados) en la lista global y descarta el lead. */
async function suppress(a: Admin, leadId: string, reason: string): Promise<string | null> {
  const pepper = process.env.SUPPRESSION_PEPPER;
  if (!pepper) return "Falta SUPPRESSION_PEPPER en el servidor: no se puede guardar la baja.";
  const { data: lead } = await a.supabase.from("leads").select("phone,email").eq("id", leadId).maybeSingle();
  if (!lead) return "No se encontró el prospecto.";
  const rows: { kind: "phone" | "email"; value_hash: string; reason: string }[] = [];
  if (lead.phone) rows.push({ kind: "phone", value_hash: contactHash("phone", lead.phone, pepper), reason });
  if (lead.email) rows.push({ kind: "email", value_hash: contactHash("email", lead.email, pepper), reason });
  if (!rows.length) return "El prospecto no tiene teléfono ni email para registrar la baja.";
  const { error } = await a.supabase
    .from("suppression_list")
    .upsert(rows, { onConflict: "kind,value_hash", ignoreDuplicates: true });
  if (error) return "No se pudo guardar la baja.";
  await a.supabase.from("leads").update({ status: "discarded" }).eq("id", leadId);
  await a.supabase.from("audit_events").insert({
    actor_id: a.user.id,
    action: "lead.suppressed",
    entity_type: "lead",
    entity_id: leadId,
    metadata: { reason },
  });
  return null;
}

export async function suppressLead(leadId: string): Promise<LeadActionState> {
  if (!UUID.test(leadId)) return { error: "Datos inválidos." };
  const a = await requireAdmin();
  const error = await suppress(a, leadId, "baja");
  revalidatePath(`/leads/${leadId}`);
  revalidatePath("/leads");
  return error ? { error } : { ok: "Baja registrada. No se le escribe más." };
}

/** Registra a mano una respuesta del prospecto. Opcionalmente la marca como pedido de baja. */
export async function registerReply(leadId: string, _p: LeadActionState, form: FormData): Promise<LeadActionState> {
  if (!UUID.test(leadId)) return { error: "Datos inválidos." };
  const parsed = parseReply({ channel: String(form.get("channel") ?? ""), body: String(form.get("body") ?? "") });
  if ("error" in parsed) return parsed;
  const a = await requireAdmin();
  const { data: lead } = await a.supabase.from("leads").select("id").eq("id", leadId).maybeSingle();
  if (!lead) return { error: "No se encontró el prospecto." };

  const { data: conv } = await a.supabase
    .from("conversations")
    .upsert({ lead_id: leadId, channel: parsed.channel }, { onConflict: "lead_id,channel" })
    .select("id")
    .single();
  if (!conv) return { error: "No se pudo abrir la conversación." };
  const { data: msg, error } = await a.supabase
    .from("messages")
    .insert({
      conversation_id: conv.id,
      direction: "inbound",
      status: "received",
      body: parsed.body,
      provider: "manual",
      sent_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error || !msg) return { error: "No se pudo guardar la respuesta." };

  await a.supabase
    .from("leads")
    .update({ status: "replied" })
    .eq("id", leadId)
    .in("status", ["new", "validated", "demo_ready", "contacted"]);
  await a.supabase.from("audit_events").insert({
    actor_id: a.user.id,
    action: "message.reply_registered",
    entity_type: "message",
    entity_id: msg.id,
    metadata: { channel: parsed.channel },
  });

  let ok = "Respuesta guardada.";
  if (form.get("baja") === "on") {
    const problem = await suppress(a, leadId, "baja");
    if (problem) {
      revalidatePath(`/leads/${leadId}`);
      return { error: `Respuesta guardada, pero la baja no: ${problem}` };
    }
    ok = "Respuesta guardada y baja registrada.";
  }
  revalidatePath(`/leads/${leadId}`);
  revalidatePath("/leads");
  return { ok };
}

/** Analiza la web actual del lead (HTTPS, responsive, señales de negocio), guarda el resultado y recalcula el score. */
export async function analyzeWebsite(leadId: string) {
  if (!UUID.test(leadId)) return;
  const { supabase, user } = await requireAdmin();
  const { data: lead } = await supabase
    .from("leads")
    .select("id,category,city,address,phone,email,has_website,website_url")
    .eq("id", leadId)
    .maybeSingle();
  if (!lead?.website_url || classifyWebsite(lead.website_url) !== "own") return;
  const profile = await profileWebsite(lead.website_url);
  const { error } = await supabase.from("lead_research").insert({
    lead_id: leadId,
    data: profile,
    sources: [{ kind: "http_profile", url: lead.website_url }],
  });
  if (error) return;
  // Doble escritura: el perfil completo queda en lead_research.data y cada señal en su fila.
  const rows = observationsFromProfile(leadId, profile);
  const obs = rows.length ? await supabase.from("observations").insert(rows) : null;
  const old = await fetchOldSiteScores(supabase, [leadId]);
  const score = computeScore({ ...lead, web: webSignalsFrom(profile), old_site_score: old.get(leadId) ?? null });
  await supabase.from("leads").update({ score }).eq("id", leadId);
  await supabase.from("audit_events").insert({
    actor_id: user.id,
    action: "lead.website_profiled",
    entity_type: "lead",
    entity_id: leadId,
    metadata: { error: profile.error, score, observations: obs?.error ? obs.error.message : rows.length },
  });
  revalidatePath(`/leads/${leadId}`);
  revalidatePath("/leads");
}

/** Revisa si la web propia del lead está vieja o rota (site-audit.ts), guarda las señales como observaciones y recalcula el score. */
export async function auditWebsite(leadId: string) {
  if (!UUID.test(leadId)) return;
  const { supabase, user } = await requireAdmin();
  const { data: lead } = await supabase
    .from("leads")
    .select("id,category,city,address,phone,email,has_website,website_url")
    .eq("id", leadId)
    .maybeSingle();
  if (!lead?.website_url || classifyWebsite(lead.website_url) !== "own") return;
  const audit = await auditSite(lead.website_url);
  const saved = await saveSiteAudit(supabase, lead, audit);
  await supabase.from("audit_events").insert({
    actor_id: user.id,
    action: "lead.site_audited",
    entity_type: "lead",
    entity_id: leadId,
    metadata: {
      error: audit.error ?? saved.error ?? null,
      old_site_score: audit.error ? null : audit.score,
      signals: audit.signals.map((s) => s.code),
      score: saved.score,
    },
  });
  revalidatePath(`/leads/${leadId}`);
  revalidatePath("/leads");
}

async function inboundOf(a: Awaited<ReturnType<typeof requireAdmin>>, leadId: string) {
  const { data, error } = await a.supabase.from("conversations").select("id").eq("lead_id", leadId);
  return error ? null : (data ?? []).map((c) => c.id);
}

/**
 * Le contestaste por fuera del panel (por teléfono, desde el WhatsApp directo): deja de estar para
 * contestar hasta que escriba de nuevo. No registra qué le dijiste.
 */
export async function markReplyHandled(leadId: string): Promise<LeadActionState> {
  if (!UUID.test(leadId)) return { error: "Datos inválidos." };
  const a = await requireAdmin();
  const convs = await inboundOf(a, leadId);
  if (!convs) return { error: "No se pudo marcar. Probá de nuevo." };
  const { data, error } = convs.length
    ? await a.supabase
        .from("messages")
        .update({ handled_at: new Date().toISOString() })
        .in("conversation_id", convs)
        .eq("direction", "inbound")
        .eq("status", "received")
        .is("handled_at", null)
        .select("id")
    : { data: [], error: null };
  if (error) return { error: "No se pudo marcar. Probá de nuevo." };
  if (!data?.length) return { error: "No hay respuestas sin contestar." };
  await a.supabase.from("audit_events").insert({
    actor_id: a.user.id,
    action: "lead.reply_handled",
    entity_type: "lead",
    entity_id: leadId,
    metadata: { messages: data.length },
  });
  revalidatePath(`/leads/${leadId}`);
  refresh();
  return { ok: "Marcada como contestada." };
}

/** Deshace la última marca de "contestada por fuera": vuelve a estar para contestar. */
export async function undoReplyHandled(leadId: string): Promise<LeadActionState> {
  if (!UUID.test(leadId)) return { error: "Datos inválidos." };
  const a = await requireAdmin();
  const convs = await inboundOf(a, leadId);
  if (!convs) return { error: "No se pudo deshacer. Probá de nuevo." };
  const { data: last } = convs.length
    ? await a.supabase
        .from("messages")
        .select("handled_at")
        .in("conversation_id", convs)
        .not("handled_at", "is", null)
        .order("handled_at", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null };
  if (!last?.handled_at) return { error: "No hay nada para deshacer." };
  const { data, error } = await a.supabase
    .from("messages")
    .update({ handled_at: null })
    .in("conversation_id", convs)
    .eq("handled_at", last.handled_at)
    .select("id");
  if (error || !data?.length) return { error: "No se pudo deshacer. Probá de nuevo." };
  await a.supabase.from("audit_events").insert({
    actor_id: a.user.id,
    action: "lead.reply_handled_undone",
    entity_type: "lead",
    entity_id: leadId,
    metadata: { messages: data.length },
  });
  revalidatePath(`/leads/${leadId}`);
  refresh();
  return { ok: "Deshecho: vuelve a estar para contestar." };
}
