/** Navegación del panel: qué sección está activa y qué cuentan los contadores. Puro. */

export type NavCountKey = "approvals" | "conversations";

export type NavItem = {
  label: string;
  /** Sin href: la sección todavía no existe y se muestra deshabilitada. */
  href?: string;
  count?: NavCountKey;
};

export const NAV: readonly NavItem[] = [
  { label: "Hoy", href: "/" },
  { label: "Prospectos", href: "/leads" },
  { label: "Aprobaciones", href: "/aprobaciones", count: "approvals" },
  { label: "Conversaciones", href: "/conversaciones", count: "conversations" },
  { label: "Demos", href: "/demos" },
  { label: "Proyectos", href: "/proyectos" },
  { label: "Métricas", href: "/metricas" },
  { label: "Aprendizaje", href: "/aprendizaje" },
  { label: "Ajustes", href: "/ajustes" },
];

/** "/" solo es activo en "/"; el resto, en su ruta y sus subrutas (no en prefijos parecidos). */
export function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export type ThreadRow = {
  direction: string;
  status: string;
  created_at: string;
  sent_at: string | null;
  /** Lo que escribió y se le contestó por fuera del panel: cuenta como respuesta nuestra en ese momento. */
  handled_at?: string | null;
  lead_id: string | null | undefined;
};

/**
 * Prospectos cuyo último mensaje del hilo (enviado o recibido) es una respuesta de ellos:
 * los que esperan que les contesten. Los borradores y pendientes no cuentan.
 */
export function unansweredLeads(rows: readonly ThreadRow[]): Set<string> {
  return new Set(waitingSince(rows).keys());
}

/**
 * Los que esperan respuesta y desde cuándo (lo último que escribieron). Una respuesta marcada como
 * contestada por fuera cuenta como un mensaje nuestro en el momento en que se marcó.
 */
export function waitingSince(rows: readonly ThreadRow[]): Map<string, string> {
  const latest = new Map<string, { at: string; inbound: boolean }>();
  for (const r of rows) {
    if (!r.lead_id) continue;
    const received = r.direction === "inbound" && r.status === "received";
    const outbound = r.direction === "outbound" && r.status === "sent";
    if (!received && !outbound) continue;
    const inbound = received && !r.handled_at;
    const at = received && r.handled_at ? r.handled_at : (r.sent_at ?? r.created_at);
    const prev = latest.get(r.lead_id);
    if (!prev || at > prev.at || (at === prev.at && !inbound)) latest.set(r.lead_id, { at, inbound });
  }
  return new Map([...latest].filter(([, v]) => v.inbound).map(([k, v]) => [k, v.at]));
}

/** Un mensaje nuestro que todavía no salió, con la firma vigente que tenga. */
export type UnsentRow = {
  lead_id: string | null | undefined;
  status: string;
  created_at: string;
  followup_number: number | null;
  approval: "pending" | "approved" | null;
};

/** Junta cada mensaje sin salir con su firma vigente: firmada si hay una aprobada, pedida si hay una pendiente. */
export function unsentRows(
  messages: readonly { id: string; status: string; created_at: string; followup_number: number | null; conversations: { lead_id: string } | null }[],
  approvals: readonly { message_id: string | null; status: string }[],
): UnsentRow[] {
  return messages.map((m) => {
    const aps = approvals.filter((a) => a.message_id === m.id);
    const approval = aps.some((a) => a.status === "approved") ? "approved" : aps.some((a) => a.status === "pending") ? "pending" : null;
    return { lead_id: m.conversations?.lead_id, status: m.status, created_at: m.created_at, followup_number: m.followup_number, approval };
  });
}

/** Cómo va nuestra respuesta a quien espera: en borrador, con la firma pedida o firmada y sin salir. */
export type OwnReply = "borrador" | "firma" | "firmada";

const RANK: Record<OwnReply, number> = { borrador: 0, firma: 1, firmada: 2 };

/**
 * Nuestra respuesta sin salir a cada prospecto que espera (la más avanzada si hay varias): no es
 * seguimiento y se redactó después de lo último que escribió. Mismo criterio que la cola de Hoy.
 */
export function ownReplies(waiting: ReadonlyMap<string, string>, unsent: readonly UnsentRow[]): Map<string, OwnReply> {
  const out = new Map<string, OwnReply>();
  for (const u of unsent) {
    const since = u.lead_id ? waiting.get(u.lead_id) : undefined;
    if (!u.lead_id || !since || u.followup_number || Date.parse(u.created_at) < Date.parse(since)) continue;
    const state: OwnReply =
      u.status === "pending_approval" && u.approval === "approved" ? "firmada" : u.status === "pending_approval" && u.approval === "pending" ? "firma" : "borrador";
    const prev = out.get(u.lead_id);
    if (!prev || RANK[state] > RANK[prev]) out.set(u.lead_id, state);
  }
  return out;
}

/** Con la respuesta ya pedida a firma, la decisión pasa a esa firma: el prospecto deja de estar para contestar. */
export const replyInFlight = (s: OwnReply | null | undefined) => s === "firma" || s === "firmada";

/** Los que hay que contestar: esperan respuesta y no tienen una nuestra pedida a firma o firmada. */
export function toAnswer(rows: readonly ThreadRow[], unsent: readonly UnsentRow[]): Set<string> {
  const waiting = waitingSince(rows);
  const own = ownReplies(waiting, unsent);
  return new Set([...waiting.keys()].filter((k) => !replyInFlight(own.get(k))));
}

/** Texto del contador para lectores de pantalla. */
export function countLabel(key: NavCountKey, n: number): string {
  if (key === "approvals") return n === 1 ? "1 pendiente" : `${n} pendientes`;
  return n === 1 ? "1 para contestar" : `${n} para contestar`;
}
