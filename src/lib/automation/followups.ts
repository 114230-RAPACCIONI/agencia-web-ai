/**
 * Paso «seguimientos» del piloto automático: para leads contactados que no respondieron deja el
 * seguimiento 1 o 2 como mensaje pendiente de aprobación. No envía nada: el admin lo aprueba en
 * /aprobaciones y lo manda con un toque, igual que el primer contacto. Corre con service_role (cron).
 */
import { followupBody, nextFollowup, type FollowupMsg } from "@/lib/outreach/followup";
import { bodyProblem, contactHash, isChannel } from "@/lib/outreach/message";
import type { Db } from "@/lib/supabase/db";

export type FollowupResult = { status: "ok" | "partial" | "stopped"; created: number; failed: number; error?: string };

const UNIQUE_VIOLATION = "23505";
const DEFAULT_LIMIT = 30;

type ConvRow = {
  id: string;
  channel: string;
  lead_id: string;
  leads: { id: string; status: string; business_name: string; phone: string | null; email: string | null } | null;
  messages: (FollowupMsg & { id: string })[];
};

async function isSuppressed(db: Db, lead: { phone: string | null; email: string | null }, pepper: string): Promise<boolean> {
  const checks: { kind: "phone" | "email"; hash: string }[] = [];
  if (lead.phone) checks.push({ kind: "phone", hash: contactHash("phone", lead.phone, pepper) });
  if (lead.email) checks.push({ kind: "email", hash: contactHash("email", lead.email, pepper) });
  for (const c of checks) {
    const { data } = await db.from("suppression_list").select("id").eq("kind", c.kind).eq("value_hash", c.hash).maybeSingle();
    if (data) return true;
  }
  return false;
}

export async function scheduleFollowups(db: Db, opts: { limit?: number; now?: Date } = {}): Promise<FollowupResult> {
  const out: FollowupResult = { status: "ok", created: 0, failed: 0 };
  const limit = opts.limit ?? DEFAULT_LIMIT;
  const now = opts.now ?? new Date();
  // Sin remitente o sin pepper no se puede armar un mensaje válido ni verificar bajas: se falla cerrado.
  const sender = process.env.OUTREACH_SENDER?.trim();
  const pepper = process.env.SUPPRESSION_PEPPER;
  if (!sender || !pepper) return { ...out, status: "stopped", error: "Faltan OUTREACH_SENDER o SUPPRESSION_PEPPER." };

  const { data: convs, error } = await db
    .from("conversations")
    .select("id,channel,lead_id,leads!inner(id,status,business_name,phone,email),messages(id,direction,status,followup_number,sent_at)")
    .eq("leads.status", "contacted")
    .limit(limit * 5);
  if (error) return { ...out, status: "stopped", error: error.message };

  // Una respuesta por cualquier canal frena los seguimientos de ese lead.
  const replied = new Set<string>();
  for (const c of (convs ?? []) as unknown as ConvRow[]) if (c.messages.some((m) => m.direction === "inbound")) replied.add(c.lead_id);

  for (const c of (convs ?? []) as unknown as ConvRow[]) {
    if (out.created >= limit) break;
    if (!c.leads || !isChannel(c.channel) || replied.has(c.lead_id)) continue;
    const n = nextFollowup(c.messages, now);
    if (!n) continue;
    const to = c.channel === "whatsapp" ? c.leads.phone : c.leads.email;
    if (!to) continue;

    try {
      if (await isSuppressed(db, c.leads, pepper)) continue;
      // El envío necesita una demo publicada a la cual apuntar el link.
      const { data: demo } = await db.from("demos").select("id").eq("lead_id", c.lead_id).eq("status", "published").limit(1).maybeSingle();
      if (!demo) continue;

      const body = followupBody(c.leads, c.channel, n, sender);
      if (bodyProblem(body)) {
        out.failed++;
        continue;
      }
      const { data: msg, error: insErr } = await db
        .from("messages")
        .insert({ conversation_id: c.id, direction: "outbound", status: "draft", body, followup_number: n })
        .select("id,body_hash")
        .single();
      // El índice único cubre la doble corrida: el seguimiento ya existe.
      if (insErr?.code === UNIQUE_VIOLATION) continue;
      if (insErr || !msg) {
        out.failed++;
        continue;
      }
      const { error: apErr } = await db.from("approvals").insert({ kind: "send_message", lead_id: c.lead_id, message_id: msg.id, payload_hash: msg.body_hash });
      if (apErr) {
        out.failed++;
        continue;
      }
      await db.from("messages").update({ status: "pending_approval" }).eq("id", msg.id);
      await db.from("audit_events").insert({
        actor_id: null,
        action: "message.followup_prepared_auto",
        entity_type: "message",
        entity_id: msg.id,
        metadata: { lead_id: c.lead_id, channel: c.channel, followup: n },
      });
      out.created++;
    } catch (e) {
      out.failed++;
      out.error = e instanceof Error ? e.message.slice(0, 200) : "Error inesperado.";
    }
  }
  if (out.failed) out.status = "partial";
  return out;
}
