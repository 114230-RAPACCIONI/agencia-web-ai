import { statusLabel } from "@/lib/leads/status";
import { demoStatusLabel } from "@/lib/demos/status";
import { projectStatusLabel } from "@/lib/projects/input";

/**
 * Un tono por momento del trabajo, no por tabla: "firma" siempre es "espera tu aprobación",
 * sea una demo, un mensaje o unas condiciones. Las clases están en globals.css (`tone-*`).
 */
export const TONES = ["nuevo", "prep", "firma", "listo", "enviado", "resp", "cerrado", "ganado"] as const;
export type Tone = (typeof TONES)[number];

/** Clases literales para que Tailwind las encuentre al escanear el código. */
export const TONE_CLASS: Record<Tone, string> = {
  nuevo: "tone-nuevo",
  prep: "tone-prep",
  firma: "tone-firma",
  listo: "tone-listo",
  enviado: "tone-enviado",
  resp: "tone-resp",
  cerrado: "tone-cerrado",
  ganado: "tone-ganado",
};

export type StatusKind = "lead" | "demo" | "message" | "approval" | "project";

const LEAD: Record<string, Tone> = {
  new: "nuevo",
  validated: "prep",
  discarded: "cerrado",
  demo_ready: "listo",
  contacted: "enviado",
  replied: "resp",
  negotiating: "resp",
  won: "ganado",
  lost: "cerrado",
};

const DEMO: Record<string, Tone> = {
  draft: "prep",
  pending_approval: "firma",
  approved: "listo",
  published: "enviado",
  expired: "cerrado",
  revoked: "cerrado",
};

const MESSAGE: Record<string, Tone> = {
  draft: "prep",
  pending_approval: "firma",
  approved: "listo",
  queued: "listo",
  sent: "enviado",
  failed: "cerrado",
  received: "resp",
};

const APPROVAL: Record<string, Tone> = {
  pending: "firma",
  approved: "listo",
  rejected: "cerrado",
  expired: "cerrado",
};

const PROJECT: Record<string, Tone> = {
  proposal: "firma",
  in_progress: "prep",
  review: "enviado",
  delivered: "ganado",
  cancelled: "cerrado",
};

const TONE_BY_KIND: Record<StatusKind, Record<string, Tone>> = {
  lead: LEAD,
  demo: DEMO,
  message: MESSAGE,
  approval: APPROVAL,
  project: PROJECT,
};

const MESSAGE_LABEL: Record<string, string> = {
  draft: "Borrador",
  pending_approval: "Pendiente de aprobación",
  approved: "Aprobado",
  queued: "En cola",
  sent: "Enviado",
  failed: "No salió",
  received: "Recibido",
};

const APPROVAL_LABEL: Record<string, string> = {
  pending: "Pendiente",
  approved: "Aprobada",
  rejected: "Rechazada",
  expired: "Vencida",
};

/** Un estado desconocido cae en "nuevo" (neutro): nunca se pinta como algo que no es. */
export function statusTone(kind: StatusKind, status: string): Tone {
  return TONE_BY_KIND[kind][status] ?? "nuevo";
}

export function statusText(kind: StatusKind, status: string): string {
  switch (kind) {
    case "lead":
      return statusLabel(status);
    case "demo":
      return demoStatusLabel(status);
    case "project":
      return projectStatusLabel(status);
    case "message":
      return MESSAGE_LABEL[status] ?? status;
    case "approval":
      return APPROVAL_LABEL[status] ?? status;
  }
}
