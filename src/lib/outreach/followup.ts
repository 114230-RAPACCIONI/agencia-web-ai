import { LINK_MARK, type Channel } from "./message";

export const MAX_FOLLOWUPS = 2;
/** Días de espera: seguimiento 1 tras el primer contacto, seguimiento 2 tras el seguimiento 1. */
export const FOLLOWUP_GAP_DAYS = { 1: 3, 2: 4 } as const;

export type FollowupMsg = {
  direction: "inbound" | "outbound";
  status: string;
  followup_number: number | null;
  sent_at: string | null;
};

/**
 * Próximo seguimiento a preparar para una conversación, o null si no corresponde:
 * hay respuesta, ya hay uno en curso, se llegó al tope o todavía no pasó la espera.
 */
export function nextFollowup(msgs: FollowupMsg[], now: Date): 1 | 2 | null {
  if (msgs.some((m) => m.direction === "inbound")) return null;
  const out = msgs.filter((m) => m.direction === "outbound");
  if (out.some((m) => m.status === "draft" || m.status === "pending_approval" || m.status === "queued")) return null;
  const sent = out.filter((m) => m.status === "sent" && m.sent_at);
  const first = sent.find((m) => m.followup_number === null);
  if (!first) return null;
  const followups = out.filter((m) => m.followup_number !== null);
  if (followups.length >= MAX_FOLLOWUPS) return null;
  const n = (followups.length + 1) as 1 | 2;
  const last = sent.reduce((a, b) => (new Date(b.sent_at!) > new Date(a.sent_at!) ? b : a));
  const due = new Date(last.sent_at!).getTime() + FOLLOWUP_GAP_DAYS[n] * 86_400_000;
  return now.getTime() >= due ? n : null;
}

type LeadForFollowup = { business_name: string };

/** Seguimiento corto: se identifica, recuerda el link y repite la baja. */
export function followupBody(lead: LeadForFollowup, channel: Channel, n: 1 | 2, sender: string): string {
  const who = sender.trim() || "[TU NOMBRE]";
  const lines =
    n === 1
      ? [
          `Hola, soy ${who} otra vez. Les escribí hace unos días por la propuesta de sitio web para ${lead.business_name}.`,
          `Por si no la vieron, el link sigue acá: ${LINK_MARK}`,
          "Si no les interesa, avisenme y no les escribo más.",
        ]
      : [
          `Hola, soy ${who}. Último mensaje, prometido: la propuesta de sitio para ${lead.business_name} está en ${LINK_MARK}`,
          "Si no es para ustedes, avisenme y no les escribo más.",
        ];
  return channel === "email" ? lines.join("\n\n") : lines.join("\n");
}
