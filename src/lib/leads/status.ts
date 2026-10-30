export const LEAD_STATUSES = [
  "new",
  "validated",
  "discarded",
  "demo_ready",
  "contacted",
  "replied",
  "negotiating",
  "won",
  "lost",
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

const LABELS: Record<LeadStatus, string> = {
  new: "Nuevo",
  validated: "Validado",
  discarded: "Descartado",
  demo_ready: "Demo lista",
  contacted: "Contactado",
  replied: "Respondió",
  negotiating: "Negociando",
  won: "Ganado",
  lost: "Perdido",
};

export function isLeadStatus(v: string | undefined): v is LeadStatus {
  return !!v && (LEAD_STATUSES as readonly string[]).includes(v);
}

export function statusLabel(v: string): string {
  return isLeadStatus(v) ? LABELS[v] : v;
}

/** Escapa los comodines de LIKE/ilike y los separadores de filtros de PostgREST. */
export function sanitizeSearch(q: string): string {
  return q.replace(/[\\%_,()]/g, " ").trim().slice(0, 80);
}
