/**
 * Lo que necesitan la lista y el detalle de Demos: filtros, cómo se nombra el diseño, el estado de la
 * vidriera y el estado de cada canal para la próxima acción. Puro y sin red.
 */
import { customPageMeta } from "@/components/demo/custom/metas";
import type { DemoContent } from "@/lib/demos/content";
import { templateById } from "@/lib/demos/templates";
import { DEMO_STEPS, type ChannelState } from "./next-action";
import type { Tone } from "./status-tone";
import type { ShopState } from "./today";
import { when } from "./today";

export type DesignRef = { custom_page: string | null; template: string | null; design_spec: unknown };

export function hasDesign(d: DesignRef): boolean {
  return !!(d.custom_page || d.template || d.design_spec);
}

/** Filtros de la lista, en el orden del trabajo. Borrador se parte en sin diseño y en preparación. */
export const DEMO_FILTERS = [
  { key: "diseno", label: "Sin diseño", tone: "prep" },
  { key: "preparacion", label: "En preparación", tone: "prep" },
  { key: "firma", label: "Esperando tu firma", tone: "firma" },
  { key: "aprobada", label: "Aprobadas", tone: "listo" },
  { key: "publicada", label: "Publicadas", tone: "enviado" },
  { key: "cerrada", label: "Cerradas", tone: "cerrado" },
] as const satisfies readonly { key: string; label: string; tone: Tone }[];

export type DemoFilter = (typeof DEMO_FILTERS)[number]["key"];

export function parseDemoFilter(raw: unknown): DemoFilter | null {
  return typeof raw === "string" && DEMO_FILTERS.some((f) => f.key === raw) ? (raw as DemoFilter) : null;
}

export function demoFilterHref(f: DemoFilter | null): string {
  return f ? `/demos?f=${f}` : "/demos";
}

/** En qué filtro cae una demo. */
export function demoFilterOf(d: DesignRef & { status: string }): DemoFilter {
  switch (d.status) {
    case "draft":
      return hasDesign(d) ? "preparacion" : "diseno";
    case "pending_approval":
      return "firma";
    case "approved":
      return "aprobada";
    case "published":
      return "publicada";
    default:
      return "cerrada";
  }
}

/**
 * Cómo se nombra el diseño: `name` es lo que lo distingue (el motivo de la página a medida o la plantilla)
 * y `kind` de dónde salió. Sin diseño, `kind` es null.
 */
export function designLabel(d: DesignRef): { name: string; kind: "A medida" | "Plantilla" | "Generada" | null } {
  const meta = customPageMeta(d.custom_page);
  if (meta) {
    const motif = meta.signature.motif.split(":")[0].trim();
    return { name: motif.charAt(0).toUpperCase() + motif.slice(1), kind: "A medida" };
  }
  if (d.custom_page) return { name: `${d.custom_page} (no registrada)`, kind: "A medida" };
  if (d.template) return { name: templateById(d.template)?.label ?? d.template, kind: "Plantilla" };
  if (d.design_spec) return { name: "Diseño generado", kind: "Generada" };
  return { name: "Sin diseño", kind: null };
}

/** Cómo se ve la vidriera de la demo. */
export function shopState(d: DesignRef & { status: string }): ShopState {
  if (d.status === "published") return "publicada";
  if (d.status === "revoked" || d.status === "expired") return "cerrada";
  return hasDesign(d) ? "borrador" : "vacia";
}

const VINILO: Record<string, string> = {
  pending_approval: "Esperando firma",
  approved: "Aprobada",
  revoked: "Revocada",
  expired: "Vencida",
};

/** El texto del vinilo de la vidriera grande. */
export function viniloText(d: DesignRef & { status: string }, expiresDay: string): string {
  if (d.status === "published") return expiresDay ? `Publicada · vence ${expiresDay}` : "Publicada";
  if (d.status === "draft") return hasDesign(d) ? "Borrador" : "Sin diseño";
  return VINILO[d.status] ?? d.status;
}

type Outbound = { id: string; status: string; direction: string; created_at: string; handled_at?: string | null };

/** El último mensaje saliente de un canal. */
export function lastOutbound<M extends Outbound>(messages: readonly M[]): M | undefined {
  return messages
    .filter((m) => m.direction === "outbound")
    .reduce<M | undefined>((last, m) => (!last || m.created_at > last.created_at ? m : last), undefined);
}

/** La última respuesta del canal si llegó después del último saliente: la que falta contestar. Lo contestado por fuera no cuenta. */
export function unanswered<M extends Outbound>(messages: readonly M[]): M | undefined {
  const out = lastOutbound(messages);
  return messages
    .filter((m) => m.direction === "inbound" && !m.handled_at && (!out || m.created_at > out.created_at))
    .reduce<M | undefined>((last, m) => (!last || m.created_at > last.created_at ? m : last), undefined);
}

const APPROVAL_RANK: Record<string, number> = { approved: 3, pending: 2 };

/**
 * Aprobación de envío vigente de cada mensaje. Puede haber varias sin consumir (una rechazada y otra
 * pedida después): manda la aprobada, después la pendiente.
 */
export function approvalByMessage(rows: readonly { message_id: string | null; status: string }[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const r of rows) {
    if (!r.message_id) continue;
    const prev = out.get(r.message_id);
    if (!prev || (APPROVAL_RANK[r.status] ?? 0) > (APPROVAL_RANK[prev] ?? 0)) out.set(r.message_id, r.status);
  }
  return out;
}

/** Estado de cada canal para `demoNextAction`: el último saliente, su aprobación y si quedó una respuesta sin contestar. */
export function channelStates(
  convs: readonly { channel: string; messages: readonly Outbound[] }[],
  approvals: ReadonlyMap<string, string>,
): ChannelState[] {
  return convs.flatMap((c) => {
    const m = lastOutbound(c.messages);
    return m ? [{ status: m.status, approval: approvals.get(m.id) ?? null, replied: !!unanswered(c.messages) }] : [];
  });
}

/** "Paso 2 de 5: Contenido", para leer el medidor de pasos. */
export function stepText(step: number | null): string {
  if (step === null) return "Fuera del flujo";
  if (step >= DEMO_STEPS.length) return "Todos los pasos hechos";
  return `Paso ${step + 1} de ${DEMO_STEPS.length}: ${DEMO_STEPS[step]}`;
}

/** "Abierta 3 veces · última hoy 10:20". */
export function viewsText(count: number, lastAt: string | null, now: number): string {
  if (!count) return "Todavía no la abrió nadie";
  const times = count === 1 ? "1 vez" : `${count} veces`;
  const last = when(lastAt, now);
  return last ? `Abierta ${times} · última ${last}` : `Abierta ${times}`;
}

/** El contenido que se firma, campo por campo. Lo vacío queda como null para mostrarlo como faltante. */
export function contentRows(c: DemoContent): { label: string; value: string | null; long?: boolean }[] {
  const or = (v: string) => (v.trim() ? v : null);
  return [
    { label: "Nombre", value: or(c.businessName) },
    { label: "Bajada", value: or(c.tagline) },
    { label: "Teléfono", value: or(c.phone) },
    { label: "WhatsApp", value: or(c.whatsapp) },
    { label: "Dirección", value: or(c.address) },
    { label: "Botón", value: or(c.ctaLabel) },
    { label: "Horarios", value: or(c.hours), long: true },
    {
      label: c.services.length === 1 ? "1 servicio" : `${c.services.length} servicios`,
      value: c.services.length ? c.services.map((s) => (s.description ? `${s.name}: ${s.description}` : s.name)).join("\n") : null,
      long: true,
    },
    { label: "Sobre el negocio", value: or(c.about), long: true },
  ];
}
