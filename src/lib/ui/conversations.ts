/**
 * Conversaciones: un hilo por prospecto con su último mensaje y si espera respuesta. Puro.
 * Solo cuentan los mensajes que salieron o llegaron: los borradores y los pendientes de firma no.
 */
import { ownReplies, replyInFlight, waitingSince, type OwnReply, type UnsentRow } from "./nav";
import { CHANNEL_LABEL, leadMeta } from "./today";

export type ConvLead = { business_name: string; category: string | null; city: string | null; status: string } | null;

export type ConvMessageRow = {
  id: string;
  direction: string;
  status: string;
  body: string;
  created_at: string;
  sent_at: string | null;
  handled_at?: string | null;
  conversations: { channel: string; lead_id: string; leads: ConvLead } | null;
};

export type ThreadSummary = {
  leadId: string;
  name: string;
  meta: string;
  leadStatus: string | null;
  /** Canal del último mensaje. */
  channel: string;
  lastMine: boolean;
  lastBody: string;
  lastAt: string;
  /** Espera respuesta y no hay una nuestra pedida a firma o firmada (lo mismo que cuenta Hoy). */
  unanswered: boolean;
  /** Nuestra respuesta sin salir, si la hay. */
  ownReply: OwnReply | null;
  count: number;
};

const real = (m: { direction: string; status: string }) =>
  (m.direction === "outbound" && m.status === "sent") || (m.direction === "inbound" && m.status === "received");

const at = (m: { sent_at: string | null; created_at: string }) => m.sent_at ?? m.created_at;

/** Un hilo por prospecto, el de actividad más reciente primero. `unsent`: nuestros mensajes que todavía no salieron. */
export function buildThreads(rows: readonly ConvMessageRow[], unsent: readonly UnsentRow[] = []): ThreadSummary[] {
  const ok = rows.filter((m) => real(m) && m.conversations?.lead_id);
  const waiting = waitingSince(ok.map((m) => ({ ...m, lead_id: m.conversations?.lead_id })));
  const own = ownReplies(waiting, unsent);
  const byLead = new Map<string, ThreadSummary>();
  for (const m of ok) {
    const c = m.conversations!;
    const prev = byLead.get(c.lead_id);
    const mine = m.direction === "outbound";
    // Mismo instante: lo nuestro va después (igual que el contador del toldo).
    const newer = !prev || at(m) > prev.lastAt || (at(m) === prev.lastAt && mine && !prev.lastMine);
    if (prev) prev.count++;
    if (!newer) continue;
    byLead.set(c.lead_id, {
      leadId: c.lead_id,
      name: c.leads?.business_name ?? "—",
      meta: leadMeta(c.leads?.category, c.leads?.city),
      leadStatus: c.leads?.status ?? null,
      channel: c.channel,
      lastMine: mine,
      lastBody: m.body,
      lastAt: at(m),
      unanswered: waiting.has(c.lead_id) && !replyInFlight(own.get(c.lead_id)),
      ownReply: own.get(c.lead_id) ?? null,
      count: prev ? prev.count : 1,
    });
  }
  return [...byLead.values()].sort((a, b) => (a.lastAt < b.lastAt ? 1 : a.lastAt > b.lastAt ? -1 : 0));
}

/** Cómo se contesta una respuesta, dicho igual en Hoy y en Conversaciones. */
export const REPLY_HOW =
  "Se contesta desde su demo: redactás el mensaje, lo firmás y lo mandás, y queda en la conversación. Si ya le contestaste por fuera del panel, marcalo así.";

export type ConvFilter = "pendientes" | "todas";

export function parseConvFilter(v: string | null | undefined): ConvFilter | null {
  return v === "pendientes" || v === "todas" ? v : null;
}

export function convHref(f: ConvFilter, lead?: string | null): string {
  const p = new URLSearchParams({ f });
  if (lead) p.set("lead", lead);
  return `/conversaciones?${p}`;
}

export type ThreadEntry = {
  id: string;
  direction: "inbound" | "outbound";
  body: string;
  at: string;
  channel: string;
  /** Nuestro, marcado como enviado al abrir la app, sin confirmar que salió. */
  unconfirmed?: boolean;
};

type ThreadConv = {
  channel: string;
  messages: readonly {
    id: string;
    direction: string;
    status: string;
    body: string;
    created_at: string;
    sent_at: string | null;
    handled_at?: string | null;
    confirmed_at?: string | null;
  }[];
};

/** El hilo entero de un prospecto, de lo más viejo a lo más nuevo, con todos sus canales juntos. */
export function threadEntries(convs: readonly ThreadConv[]): ThreadEntry[] {
  return convs
    .flatMap((c) =>
      c.messages.filter(real).map((m) => ({
        id: m.id,
        direction: m.direction === "outbound" ? ("outbound" as const) : ("inbound" as const),
        body: m.body,
        at: at(m),
        channel: CHANNEL_LABEL[c.channel] ?? (c.channel === "other" ? "Otro" : c.channel),
        ...(m.direction === "outbound" && m.confirmed_at === null ? { unconfirmed: true } : {}),
      })),
    )
    .sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.direction === "inbound" ? -1 : 1));
}

/**
 * Cuándo se marcó como contestado por fuera, si eso es lo último del hilo: después no escribió nadie.
 * Si escribió de nuevo o le mandamos algo, ya no hay nada que mostrar ni deshacer.
 */
export function handledAt(convs: readonly ThreadConv[]): string | null {
  let last: { at: string; handled: boolean } | null = null;
  for (const m of convs.flatMap((c) => c.messages).filter(real)) {
    const ev = m.direction === "inbound" && m.handled_at ? { at: m.handled_at, handled: true } : { at: at(m), handled: false };
    if (!last || ev.at > last.at || (ev.at === last.at && !ev.handled)) last = ev;
  }
  return last?.handled ? last.at : null;
}
