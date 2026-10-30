export const PROJECT_STATUSES = ["proposal", "in_progress", "review", "delivered", "cancelled"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

const LABELS: Record<ProjectStatus, string> = {
  proposal: "Propuesta",
  in_progress: "En curso",
  review: "En revisión",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

export const CURRENCIES = ["ARS", "USD"] as const;

export function isProjectStatus(v: string): v is ProjectStatus {
  return (PROJECT_STATUSES as readonly string[]).includes(v);
}

export function projectStatusLabel(v: string): string {
  return isProjectStatus(v) ? LABELS[v] : v;
}

export type ProjectInput = {
  name: string;
  price_amount: number;
  currency: (typeof CURRENCIES)[number];
  notes: string | null;
};

export function parseProject(raw: {
  name: string;
  price: string;
  currency: string;
  notes: string;
}): ProjectInput | { error: string } {
  const name = raw.name.trim();
  if (!name) return { error: "Poné un nombre para el proyecto." };
  if (name.length > 120) return { error: "El nombre es muy largo (máximo 120)." };
  const price = Number(raw.price.trim().replace(",", "."));
  if (!raw.price.trim() || !Number.isFinite(price) || price < 0) return { error: "El precio tiene que ser un número." };
  if (price > 999_999_999) return { error: "El precio es demasiado alto." };
  if (!(CURRENCIES as readonly string[]).includes(raw.currency)) return { error: "Elegí la moneda." };
  const notes = raw.notes.replace(/\r\n/g, "\n").trim();
  if (notes.length > 2000) return { error: "Las notas pasan de 2000 caracteres." };
  return {
    name,
    price_amount: Math.round(price * 100) / 100,
    currency: raw.currency as ProjectInput["currency"],
    notes: notes || null,
  };
}
