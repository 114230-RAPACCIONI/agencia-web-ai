/**
 * Lo que necesita el detalle del prospecto: la pestaña, adónde lleva la próxima acción,
 * el estado de las condiciones de cada proyecto y el recorrido. Puro: `now` llega de afuera.
 */
import { statusLabel } from "@/lib/leads/status";
import { projectStatusLabel } from "@/lib/projects/input";
import type { LeadNextAction } from "./next-action";

export const LEAD_TABS = ["resumen", "conversacion", "propuesta"] as const;
export type LeadTab = (typeof LEAD_TABS)[number];

/** `?tab=` sin confiar en él: lo que no se reconoce es Resumen. */
export function parseLeadTab(raw: unknown): LeadTab {
  return typeof raw === "string" && (LEAD_TABS as readonly string[]).includes(raw) ? (raw as LeadTab) : "resumen";
}

export function leadTabHref(leadId: string, tab: LeadTab, hash = ""): string {
  return `/leads/${leadId}${tab === "resumen" ? "" : `?tab=${tab}`}${hash}`;
}

export type TermsState = "approved" | "pending" | "none";

export type TermsApprovalRow = {
  project_id: string | null;
  status: string;
  consumed_at: string | null;
  expires_at: string;
};

/**
 * Estado de las condiciones de cada proyecto según su aprobación más reciente (las filas llegan
 * de la más nueva a la más vieja). Una aprobada ya usada o vencida no habilita nada.
 */
export function termsByProject(rows: readonly TermsApprovalRow[], now: number): Map<string, TermsState> {
  const out = new Map<string, TermsState>();
  for (const x of rows) {
    if (!x.project_id || out.has(x.project_id)) continue;
    const live = x.status === "approved" && !x.consumed_at && Date.parse(x.expires_at) > now;
    out.set(x.project_id, live ? "approved" : x.status === "pending" ? "pending" : "none");
  }
  return out;
}

export type ActionTarget =
  | { type: "link"; href: string; label: string }
  | { type: "create_demo"; label: string }
  | { type: "terms"; projectId: string }
  | { type: "none" };

const DEMO_VERB: Partial<Record<LeadNextAction["key"], string>> = {
  design: "Abrir el resumen para diseñar",
  review: "Revisar el contenido",
  request_approval: "Pedir la aprobación",
  approve: "Revisar y aprobar la demo",
  publish: "Publicar la demo",
  draft_message: "Redactar el mensaje",
  request_send_approval: "Revisar el mensaje",
  approve_message: "Revisar y aprobar el mensaje",
  send: "Mandar el mensaje",
  await_reply: "Ver la demo",
};

/**
 * Qué botón lleva la próxima acción. Lo que se firma con el texto o la vista previa a la vista
 * (demo, mensaje) se resuelve en la demo; las condiciones, que están en esta pantalla, acá mismo.
 */
export function actionTarget(
  a: Pick<LeadNextAction, "key" | "title" | "demoIndex">,
  ctx: { leadId: string; demoIds: readonly string[]; projects: readonly { id: string; status: string; terms: TermsState }[] },
): ActionTarget {
  const tab = (t: LeadTab, label: string, hash = ""): ActionTarget => ({ type: "link", href: leadTabHref(ctx.leadId, t, hash), label });
  switch (a.key) {
    case "approve_terms": {
      const p = ctx.projects.find((x) => x.status === "proposal" && x.terms === "pending");
      return p ? { type: "terms", projectId: p.id } : tab("propuesta", "Ver la propuesta");
    }
    case "start_project":
      return tab("propuesta", "Ir a la propuesta");
    case "proposal":
      return tab("propuesta", "Armar la propuesta", "#nueva-propuesta");
    case "await_terms":
      return tab("propuesta", "Ver la propuesta");
    case "follow_project":
      return tab("propuesta", "Ver el proyecto");
    case "answer":
      return tab("conversacion", "Abrir la conversación", "#responder");
    case "add_contact":
      return { type: "link", href: "#contacto", label: "Cargar un contacto" };
    case "create_demo":
      return { type: "create_demo", label: a.title };
    case "closed_lead":
    case "closed":
      return { type: "none" };
    default: {
      const id = a.demoIndex == null ? undefined : ctx.demoIds[a.demoIndex];
      const label = DEMO_VERB[a.key];
      return id && label ? { type: "link", href: `/demos/${id}`, label } : { type: "none" };
    }
  }
}

const EVENT: Record<string, string> = {
  "lead.edited": "Datos editados",
  "lead.meeting_set": "Reunión registrada",
  "lead.meeting_cleared": "Reunión quitada",
  "lead.suppressed": "Dado de baja",
  "lead.website_profiled": "Web analizada",
  "lead.site_audited": "Web revisada",
  "demo.created": "Demo creada, pendiente de diseño",
  "demo.prepared_auto": "Demo preparada por el piloto automático",
  "demo.custom_page_assigned": "Página a medida asignada",
  "demo.custom_page_cleared": "Página a medida quitada",
  "demo.content_saved": "Contenido de la demo guardado",
  "demo.copy_generated": "Textos de la demo generados",
  "demo.copy_imported": "Textos de la demo importados",
  "demo.approval_requested": "Aprobación de la demo pedida",
  "demo.approved": "Demo aprobada",
  "demo.approval_rejected": "Aprobación de la demo rechazada",
  "demo.published": "Demo publicada",
  "demo.link_regenerated": "Link de la demo regenerado",
  "demo.revoked": "Link de la demo revocado",
  "message.drafted": "Mensaje redactado",
  "message.edited": "Mensaje editado",
  "message.approval_requested": "Aprobación del mensaje pedida",
  "message.approved": "Mensaje aprobado",
  "message.approval_rejected": "Aprobación del mensaje rechazada",
  "message.sent_manual": "Mensaje mandado",
  "message.followup_prepared_auto": "Seguimiento preparado por el piloto automático",
  "message.reply_registered": "Respuesta registrada",
  "message.delivery_confirmed": "Confirmado: el mensaje salió",
  "message.not_sent": "El mensaje no salió",
  "lead.reply_handled": "Contestada por fuera del panel",
  "lead.reply_handled_undone": "Se deshizo «contestada por fuera»",
  "project.created": "Propuesta cargada",
  "project.terms_approval_requested": "Aprobación de condiciones pedida",
  "project.terms_approved": "Condiciones aprobadas",
  "project.terms_rejected": "Condiciones rechazadas",
};

/** Una línea del recorrido, o null si el evento no se muestra (el alta va aparte, desde la fecha del prospecto). */
export function eventLine(action: string, metadata: unknown): string | null {
  const m = (metadata && typeof metadata === "object" ? metadata : {}) as Record<string, unknown>;
  if (action === "lead.status_changed") return typeof m.status === "string" ? `Estado: ${statusLabel(m.status)}` : "Estado cambiado";
  if (action === "project.status_changed") return typeof m.to === "string" ? `Proyecto: ${projectStatusLabel(m.to)}` : "Proyecto cambiado";
  return EVENT[action] ?? null;
}

const SOURCE: Record<string, string> = {
  osm: "OpenStreetMap",
  overture: "Overture Maps",
  manual: "Cargado a mano",
  csv: "Importado de un CSV",
};

export function sourceLabel(source: string | null | undefined): string {
  if (!source) return "Origen sin dato";
  return SOURCE[source] ?? source;
}

/** Ancho de cada barra del score, relativo al aporte más grande de la lista (0 a 100). */
export function pointsWidth(points: number, all: readonly number[]): number {
  const max = Math.max(0, ...all);
  if (max <= 0 || points <= 0) return 0;
  return Math.round((points / max) * 100);
}

/** "Respondió ayer 18:30", "Le escribimos hace 3 días" o "Todavía no". `whenText` ya viene formateado. */
export function conversationFact(last: { direction: "inbound" | "outbound"; whenText: string } | null): string {
  if (!last) return "Todavía no";
  return last.direction === "inbound" ? `Respondió ${last.whenText}` : `Le escribimos ${last.whenText}`;
}
