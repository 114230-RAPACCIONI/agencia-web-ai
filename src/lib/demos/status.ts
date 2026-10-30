export const DEMO_STATUSES = [
  "draft",
  "pending_approval",
  "approved",
  "published",
  "expired",
  "revoked",
] as const;

const LABELS: Record<string, string> = {
  draft: "Borrador",
  pending_approval: "Esperando aprobación",
  approved: "Aprobada",
  published: "Publicada",
  expired: "Vencida",
  revoked: "Revocada",
};

export function demoStatusLabel(status: string): string {
  return LABELS[status] ?? status;
}
