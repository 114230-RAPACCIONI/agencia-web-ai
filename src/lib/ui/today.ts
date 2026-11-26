/**
 * Lo que necesita la pantalla Hoy: plazos, fechas cortas y la cola de decisiones agrupada.
 * Puro: `now` llega de afuera, así los tests no dependen del reloj.
 */
import type { Tone } from "./status-tone";

/** Tomi trabaja en hora argentina: "hoy" y "ayer" se cuentan en esa zona. */
export const TZ = "America/Argentina/Buenos_Aires";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export type Deadline = { text: string; urgent: boolean };

/**
 * Plazo de una aprobación. `verb` cambia según qué vence: "vence" para una firma pendiente,
 * "firma vigente" para una ya dada que se usa al publicar o mandar.
 */
export function deadline(expiresAt: string | null | undefined, now: number, verb: "vence" | "vigente" = "vence"): Deadline | null {
  if (!expiresAt) return null;
  const left = Date.parse(expiresAt) - now;
  if (Number.isNaN(left)) return null;
  if (left <= 0) return { text: verb === "vence" ? "venció" : "firma vencida", urgent: true };
  const urgent = left < 2 * DAY;
  if (left < DAY) {
    const h = Math.max(1, Math.ceil(left / HOUR));
    return { text: verb === "vence" ? `vence en ${h} h` : `firma vigente ${h} h`, urgent };
  }
  const d = Math.floor(left / DAY);
  const days = d === 1 ? "1 día" : `${d} días`;
  return { text: verb === "vence" ? `vence en ${days}` : `firma vigente ${days}`, urgent };
}

const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const hourFmt = new Intl.DateTimeFormat("es-AR", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
const longFmt = new Intl.DateTimeFormat("es-AR", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });

/** Días de calendario (en hora argentina) entre dos instantes. */
function calendarDays(from: number, to: number): number {
  const a = Date.parse(dayKey.format(from));
  const b = Date.parse(dayKey.format(to));
  return Math.round((b - a) / DAY);
}

/** Cuándo pasó algo, corto: "hoy 09:40", "ayer 18:30", "hace 3 días" o "13 nov". */
export function when(iso: string | null | undefined, now: number): string {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const d = calendarDays(t, now);
  if (d <= 0) return `hoy ${hourFmt.format(t)}`;
  if (d === 1) return `ayer ${hourFmt.format(t)}`;
  if (d < 7) return `hace ${d} días`;
  return dayMonth(iso);
}

/** ¿Pasó hoy, en hora argentina? */
export function isToday(iso: string | null | undefined, now: number): boolean {
  if (!iso) return false;
  const t = Date.parse(iso);
  return !Number.isNaN(t) && calendarDays(t, now) === 0;
}

/** Inicio del día de hoy en hora argentina, en ISO (para filtrar en la base). */
export function startOfToday(now: number): string {
  // Argentina no tiene horario de verano desde 2009: el desfase fijo de -03:00 alcanza.
  return new Date(`${dayKey.format(now)}T00:00:00-03:00`).toISOString();
}

/** "Miércoles 25 de noviembre". */
export function longDate(now: number): string {
  const s = longFmt.format(now).replace(",", "");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Techo diario de WhatsApp mandado a mano: docs/PLAN_CAPTACION.md da 60 a 100 por persona antes de arriesgar
 * el número. Se toma el piso. Es un aviso: el servidor no bloquea el envío por esto.
 */
export const DAILY_SEND_CEILING = 60;

export type SendCeiling = { sent: number; max: number; ratio: number; level: "ok" | "cerca" | "tope"; text: string };

/** "12 de 60", la fracción para la barra y si ya está cerca (80 %) o en el techo. */
export function sendCeiling(sent: number, max: number = DAILY_SEND_CEILING): SendCeiling {
  const n = Math.max(0, Math.floor(Number.isFinite(sent) ? sent : 0));
  const ratio = max > 0 ? Math.min(1, n / max) : 1;
  const level = n >= max ? "tope" : n >= max * 0.8 ? "cerca" : "ok";
  return { sent: n, max, ratio, level, text: `${n} de ${max}` };
}

/** "7 decisiones te esperan." */
export function decisionsLine(n: number): string {
  if (n <= 0) return "No hay decisiones pendientes.";
  return n === 1 ? "1 decisión te espera." : `${n} decisiones te esperan.`;
}

/** Primera línea de un mensaje, cortada con comillas: «Hola, ¿cómo andan?…». */
export function excerpt(body: string, max = 80): string {
  const line = body.trim().split(/\n+/)[0]?.trim() ?? "";
  const cut = line.length > max ? `${line.slice(0, max - 1).trimEnd()}…` : line;
  return `«${cut}»`;
}

export const CHANNEL_LABEL: Record<string, string> = { whatsapp: "WhatsApp", email: "Email" };

/** "Primer mensaje · WhatsApp", "Seguimiento 2 · Email" o "Respuesta · WhatsApp". */
export function messageWhat(channel: string | null | undefined, followup: number | null | undefined, reply = false): string {
  const ch = CHANNEL_LABEL[channel ?? ""] ?? channel ?? "";
  const what = followup ? `Seguimiento ${followup}` : reply ? "Respuesta" : "Primer mensaje";
  return ch ? `${what} · ${ch}` : what;
}

/** Rubro y ciudad en una línea. */
export function leadMeta(category: string | null | undefined, city: string | null | undefined): string {
  const cat = category ? category.charAt(0).toUpperCase() + category.slice(1) : "";
  return [cat, city].filter(Boolean).join(" · ");
}

export type QueueKind =
  | "demo_firma"
  | "msg_firma"
  | "terms_firma"
  | "respuesta"
  | "demo_publicar"
  | "msg_mandar"
  | "msg_confirmar"
  | "demo_pedir"
  | "demo_revisar"
  | "demo_diseno";

export type QueueGroupId = "firma" | "contestar" | "mandar" | "preparar";

/** `byKind`: dentro del grupo va primero lo más avanzado (el orden de `kinds`), después lo más viejo. */
/** Las respuestas van primero: es donde empieza una venta y se enfría más rápido que una firma. */
export const QUEUE_GROUPS: readonly { id: QueueGroupId; title: string; hint: string; kinds: readonly QueueKind[]; byKind?: boolean }[] = [
  { id: "contestar", title: "Para contestar", hint: "Respondieron y todavía no les contestaste", kinds: ["respuesta"] },
  { id: "firma", title: "Esperando tu firma", hint: "Nada sale sin tu firma", kinds: ["demo_firma", "msg_firma", "terms_firma"] },
  { id: "mandar", title: "Firmado, falta que salga", hint: "Publicar arma el link; mandar abre WhatsApp o el mail", kinds: ["demo_publicar", "msg_mandar", "msg_confirmar"] },
  {
    id: "preparar",
    title: "Para preparar",
    hint: "Las demos se diseñan en una sesión de código, no acá",
    kinds: ["demo_pedir", "demo_revisar", "demo_diseno"],
    byKind: true,
  },
];

export type QueueItem = {
  /** Lo que se elige en la cola: `demo:<id>`, `msg:<id>`, `lead:<id>` o `terms:<id>`. No cambia al avanzar de paso. */
  key: string;
  kind: QueueKind;
  leadId: string;
  name: string;
  meta: string;
  what: string;
  detail: string;
  tag: { tone: Tone; text: string };
  /** Plazo o cuándo pasó. */
  when: Deadline;
  /** Verbo de la fila: "Firmar", "Mandar", "Copiar resumen"… */
  verb: string;
  /** Orden dentro del grupo: lo que vence o espera hace más, primero. */
  sortAt: number;
  /** Pantalla donde se resuelve entera (la que se abre en celular, sin atril). */
  href: string;
  /** Captura guardada de la demo que se muestra en la fila, si hay. */
  thumb: string | null;
  /** Cómo se ve la vidriera de la fila; null = el prospecto no tiene demo. */
  shop: ShopState | null;
};

export type ShopState = "vacia" | "borrador" | "publicada" | "cerrada";

export type QueueGroup = {
  id: QueueGroupId;
  title: string;
  hint: string;
  items: QueueItem[];
  total: number;
};

/** Agrupa, ordena y corta cada grupo a `limit`. Los grupos vacíos no aparecen. */
export function groupQueue(items: readonly QueueItem[], limit: number): QueueGroup[] {
  return QUEUE_GROUPS.flatMap((g) => {
    const rank = (i: QueueItem) => (g.byKind ? g.kinds.indexOf(i.kind) : 0);
    const mine = items
      .filter((i) => g.kinds.includes(i.kind))
      .sort((a, b) => rank(a) - rank(b) || a.sortAt - b.sortAt || a.name.localeCompare(b.name));
    return mine.length ? [{ id: g.id, title: g.title, hint: g.hint, items: mine.slice(0, limit), total: mine.length }] : [];
  });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SEL_TYPES = ["demo", "msg", "lead", "terms"] as const;
export type Selection = { type: (typeof SEL_TYPES)[number]; id: string; key: string };

/** Lee `?sel=` sin confiar en él: tipo conocido y UUID, o nada. */
export function parseSelection(raw: unknown): Selection | null {
  if (typeof raw !== "string") return null;
  const [type, id, extra] = raw.split(":");
  if (extra !== undefined || !id || !UUID.test(id)) return null;
  if (!(SEL_TYPES as readonly string[]).includes(type)) return null;
  return { type: type as Selection["type"], id: id.toLowerCase(), key: `${type}:${id.toLowerCase()}` };
}

/** Lo que falta cargar en el contenido de una demo: "sin horarios ni dirección", o "" si está todo. */
export function missingLine(c: { hours: string; phone: string; whatsapp: string; address: string; services: readonly unknown[] }): string {
  const faltan = [
    !c.hours && "horarios",
    !c.phone && !c.whatsapp && "teléfono",
    !c.address && "dirección",
    !c.services.length && "servicios",
  ].filter((x): x is string => !!x);
  if (!faltan.length) return "";
  if (faltan.length === 1) return `sin ${faltan[0]}`;
  return `sin ${faltan.slice(0, -1).join(", ")} ni ${faltan.at(-1)}`;
}

const dayMonthFmt = new Intl.DateTimeFormat("es-AR", { timeZone: TZ, day: "numeric", month: "short" });

/** "9 dic". */
export function dayMonth(iso: string | null | undefined): string {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(t) ? "" : dayMonthFmt.format(t).replace(".", "");
}
