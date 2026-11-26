"use server";

import { refresh, revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { DEPLOY_CMD, demoLink, siteState } from "@/lib/demos/site";
import { angleFor } from "@/lib/outreach/angle";
import {
  bodyProblem,
  contactHash,
  defaultBody,
  fillLink,
  isChannel,
  nextVariant,
  sendHref,
} from "@/lib/outreach/message";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LINK_DAYS = 14;

export type OutreachState = { error?: string; href?: string; done?: string } | null;
type Admin = Awaited<ReturnType<typeof requireAdmin>>;

async function audit(a: Admin, action: string, messageId: string, demoId: string, metadata: Record<string, string> = {}) {
  await a.supabase.from("audit_events").insert({
    actor_id: a.user.id,
    action,
    entity_type: "message",
    entity_id: messageId,
    metadata,
  });
  revalidatePath(`/demos/${demoId}`);
}

/** ¿El contacto del lead está en la lista de bajas? Sin pepper no se envía. */
async function isSuppressed(a: Admin, lead: { phone: string | null; email: string | null }) {
  const pepper = process.env.SUPPRESSION_PEPPER;
  if (!pepper) return { error: "Falta SUPPRESSION_PEPPER en el servidor: no se puede verificar la lista de bajas." };
  const checks: { kind: "phone" | "email"; hash: string }[] = [];
  if (lead.phone) checks.push({ kind: "phone", hash: contactHash("phone", lead.phone, pepper) });
  if (lead.email) checks.push({ kind: "email", hash: contactHash("email", lead.email, pepper) });
  for (const c of checks) {
    const { data } = await a.supabase
      .from("suppression_list")
      .select("id")
      .eq("kind", c.kind)
      .eq("value_hash", c.hash)
      .maybeSingle();
    if (data) return { blocked: true as const };
  }
  return { blocked: false as const };
}

async function loadMessage(a: Admin, messageId: string) {
  const { data } = await a.supabase
    .from("messages")
    .select("id,status,body,body_hash,conversations(id,channel,lead_id,leads(business_name,phone,email))")
    .eq("id", messageId)
    .eq("direction", "outbound")
    .maybeSingle();
  return data;
}

export async function draftMessage(demoId: string, channel: string): Promise<OutreachState> {
  if (!UUID.test(demoId) || !isChannel(channel)) return { error: "Datos inválidos." };
  const a = await requireAdmin();
  const { data: demo } = await a.supabase
    .from("demos")
    .select("id,status,lead_id,leads(business_name,category,phone,email,has_website)")
    .eq("id", demoId)
    .maybeSingle();
  if (!demo?.leads || demo.status !== "published") return { error: "La demo tiene que estar publicada." };
  const to = channel === "whatsapp" ? demo.leads.phone : demo.leads.email;
  if (!to) return { error: channel === "whatsapp" ? "El prospecto no tiene teléfono." : "El prospecto no tiene email." };
  const sup = await isSuppressed(a, demo.leads);
  if ("error" in sup) return { error: sup.error };
  if (sup.blocked) return { error: "Este contacto está en la lista de bajas. No se le escribe." };

  const { data: conv, error: cErr } = await a.supabase
    .from("conversations")
    .upsert({ lead_id: demo.lead_id, channel }, { onConflict: "lead_id,channel" })
    .select("id")
    .single();
  if (cErr || !conv) return { error: "No se pudo abrir la conversación." };
  const { data: prev } = await a.supabase
    .from("messages")
    .select("variant")
    .eq("direction", "outbound")
    .is("followup_number", null)
    .not("variant", "is", null)
    .limit(1000);
  const variant = nextVariant((prev ?? []).map((r) => r.variant));
  // Último análisis de su web: si no hay o falla la lectura, el mensaje sale sin ángulo.
  const { data: research } = await a.supabase
    .from("lead_research")
    .select("data")
    .eq("lead_id", demo.lead_id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const angle = angleFor(demo.leads.has_website, research?.data);
  const { data: msg, error } = await a.supabase
    .from("messages")
    .insert({
      conversation_id: conv.id,
      direction: "outbound",
      status: "draft",
      variant,
      body: defaultBody(demo.leads, channel, process.env.OUTREACH_SENDER ?? "", variant, angle?.line),
    })
    .select("id")
    .single();
  if (error || !msg) return { error: "No se pudo crear el borrador." };
  await audit(a, "message.drafted", msg.id, demoId, { channel, variant, angle: angle?.code ?? "none" });
  return null;
}

export async function saveMessage(demoId: string, messageId: string, _p: OutreachState, form: FormData): Promise<OutreachState> {
  if (!UUID.test(demoId) || !UUID.test(messageId)) return { error: "Datos inválidos." };
  const body = String(form.get("body") ?? "").replace(/\r\n/g, "\n").trim();
  if (!body) return { error: "El mensaje no puede estar vacío." };
  const a = await requireAdmin();
  const { data, error } = await a.supabase
    .from("messages")
    .update({ body })
    .eq("id", messageId)
    .eq("status", "draft")
    .select("id");
  if (error || !data?.length) return { error: "Solo se edita un borrador." };
  await audit(a, "message.edited", messageId, demoId);
  return null;
}

export async function requestSendApproval(demoId: string, messageId: string): Promise<OutreachState> {
  if (!UUID.test(demoId) || !UUID.test(messageId)) return { error: "Datos inválidos." };
  const a = await requireAdmin();
  const m = await loadMessage(a, messageId);
  if (!m || m.status !== "draft" || !m.conversations) return { error: "Solo se pide aprobación de un borrador." };
  const problem = bodyProblem(m.body);
  if (problem) return { error: problem };
  const { error } = await a.supabase.from("approvals").insert({
    kind: "send_message",
    lead_id: m.conversations.lead_id,
    message_id: m.id,
    payload_hash: m.body_hash,
  });
  if (error) return { error: "No se pudo pedir la aprobación." };
  await a.supabase.from("messages").update({ status: "pending_approval" }).eq("id", m.id);
  await audit(a, "message.approval_requested", m.id, demoId);
  return null;
}

export async function decideSendApproval(demoId: string, messageId: string, approve: boolean): Promise<OutreachState> {
  if (!UUID.test(demoId) || !UUID.test(messageId)) return { error: "Datos inválidos." };
  const a = await requireAdmin();
  const { data: ap } = await a.supabase
    .from("approvals")
    .update({
      status: approve ? "approved" : "rejected",
      decided_at: new Date().toISOString(),
      decided_by: a.user.id,
    })
    .eq("message_id", messageId)
    .eq("kind", "send_message")
    .eq("status", "pending")
    .select("id");
  if (!ap?.length) return { error: "No hay una aprobación pendiente para este mensaje." };
  if (!approve) await a.supabase.from("messages").update({ status: "draft" }).eq("id", messageId);
  await audit(a, approve ? "message.approved" : "message.approval_rejected", messageId, demoId);
  return null;
}

/**
 * Arma el texto final con el link fijo de la demo (tiene que estar subida) y marca el mensaje como enviado (manual).
 * El trigger de la base exige aprobación vigente con el hash exacto y envíos no pausados.
 */
export async function sendMessage(demoId: string, messageId: string): Promise<OutreachState> {
  if (!UUID.test(demoId) || !UUID.test(messageId)) return { error: "Datos inválidos." };
  const a = await requireAdmin();
  const m = await loadMessage(a, messageId);
  const conv = m?.conversations;
  if (!m || !conv?.leads || m.status !== "pending_approval") return { error: "El mensaje no está listo para enviar." };
  const to = conv.channel === "whatsapp" ? conv.leads.phone : conv.leads.email;
  if (!isChannel(conv.channel) || !to) return { error: "Falta el contacto del prospecto." };
  const sup = await isSuppressed(a, conv.leads);
  if ("error" in sup) return { error: sup.error };
  if (sup.blocked) return { error: "Este contacto está en la lista de bajas. No se le escribe." };

  const { data: d } = await a.supabase
    .from("demos")
    .select("status,public_slug,live_slug,expires_at")
    .eq("id", demoId)
    .eq("lead_id", conv.lead_id)
    .maybeSingle();
  if (!d || d.status !== "published" || !d.public_slug) return { error: "La demo no está publicada." };
  const site = siteState(d, Date.now());
  if (site !== "en_la_web") return { error: site === "falta_subir" ? `La demo todavía no está subida: corré ${DEPLOY_CMD}.` : "El link de la demo venció. Generá uno nuevo y subilo." };
  const link = demoLink(d.public_slug);
  if (!link) return { error: "Falta configurar DEMOS_SITE_URL: no se puede armar el link." };

  // El link es fijo: mandar no lo cambia, solo le da al prospecto 14 días desde hoy para verlo.
  const expires = new Date(Math.max(Date.parse(d.expires_at ?? "") || 0, Date.now() + LINK_DAYS * 86_400_000)).toISOString();
  const { data: demo } = await a.supabase
    .from("demos")
    .update({ expires_at: expires })
    .eq("id", demoId)
    .eq("status", "published")
    .eq("public_slug", d.public_slug)
    .select("id");
  if (!demo?.length) return { error: "La demo cambió mientras mandabas. Recargá la página." };
  const href = sendHref(
    conv.channel,
    to,
    fillLink(m.body, link),
    `Propuesta de sitio web para ${conv.leads.business_name}`,
  );
  if (!href) return { error: "El contacto del prospecto no es válido." };

  const { error } = await a.supabase
    .from("messages")
    .update({ status: "sent", provider: "manual", sent_at: new Date().toISOString() })
    .eq("id", m.id);
  if (error) {
    return {
      error: error.message.includes("paused")
        ? "El envío está pausado. Reanudalo en Ajustes."
        : "No se pudo enviar: falta una aprobación vigente con este texto exacto.",
    };
  }
  await a.supabase.from("leads").update({ status: "contacted" }).eq("id", conv.lead_id).in("status", ["new", "validated", "demo_ready"]);
  await audit(a, "message.sent_manual", m.id, demoId, { channel: conv.channel });
  return { href };
}

/** Por qué no se puede confirmar ni deshacer: ya se confirmó, ya se marcó que no salió o nunca se mandó. */
const NOT_PENDING = "Ese mensaje ya no espera confirmación. Recargá la página.";

async function auditMessage(a: Admin, action: string, messageId: string, metadata: Record<string, string> = {}) {
  await a.supabase.from("audit_events").insert({ actor_id: a.user.id, action, entity_type: "message", entity_id: messageId, metadata });
}

/** Al mandar, el mensaje queda como enviado apenas se abre la app: esto confirma que de verdad salió. */
export async function confirmSent(messageId: string): Promise<OutreachState> {
  if (!UUID.test(messageId)) return { error: "Datos inválidos." };
  const a = await requireAdmin();
  const { data, error } = await a.supabase
    .from("messages")
    .update({ confirmed_at: new Date().toISOString() })
    .eq("id", messageId)
    .eq("direction", "outbound")
    .eq("status", "sent")
    .is("confirmed_at", null)
    .select("id");
  if (error || !data?.length) return { error: NOT_PENDING };
  await auditMessage(a, "message.delivery_confirmed", messageId);
  refresh();
  return { done: "Confirmado: salió." };
}

/**
 * No salió: el mensaje queda como no enviado y se arma un borrador con el mismo texto. La firma ya se
 * usó, así que para mandarlo hay que firmarlo de nuevo. Si era un seguimiento, el número pasa al borrador.
 */
export async function markNotSent(messageId: string): Promise<OutreachState> {
  if (!UUID.test(messageId)) return { error: "Datos inválidos." };
  const a = await requireAdmin();
  const { data: m } = await a.supabase
    .from("messages")
    .select("id,body,variant,followup_number,conversation_id,conversations(lead_id)")
    .eq("id", messageId)
    .eq("direction", "outbound")
    .eq("status", "sent")
    .is("confirmed_at", null)
    .maybeSingle();
  if (!m) return { error: NOT_PENDING };
  const { data: failed, error } = await a.supabase
    .from("messages")
    .update({ status: "failed", followup_number: null })
    .eq("id", m.id)
    .eq("status", "sent")
    .is("confirmed_at", null)
    .select("id");
  if (error || !failed?.length) return { error: NOT_PENDING };

  const { data: copy } = await a.supabase
    .from("messages")
    .insert({
      conversation_id: m.conversation_id,
      direction: "outbound",
      status: "draft",
      body: m.body,
      variant: m.variant,
      followup_number: m.followup_number,
    })
    .select("id")
    .single();

  // Si era lo único que le habíamos mandado, deja de figurar como contactado.
  const leadId = m.conversations?.lead_id;
  if (leadId) {
    const { count, error: cErr } = await a.supabase
      .from("messages")
      .select("id,conversations!inner(lead_id)", { count: "exact", head: true })
      .eq("conversations.lead_id", leadId)
      .eq("direction", "outbound")
      .eq("status", "sent");
    if (!cErr && count === 0) await a.supabase.from("leads").update({ status: "demo_ready" }).eq("id", leadId).eq("status", "contacted");
  }
  await auditMessage(a, "message.not_sent", m.id, copy ? { draft: copy.id } : {});
  refresh();
  return copy
    ? { done: "Quedó como que no salió. Hay un borrador con el mismo texto: pedí la firma de nuevo para mandarlo." }
    : { error: "Quedó como que no salió, pero no se pudo armar el borrador. Redactá otro desde la demo." };
}
