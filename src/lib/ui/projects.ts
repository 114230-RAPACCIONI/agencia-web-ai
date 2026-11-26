/** Proyectos: filtros por estado y totales por moneda. Puro. */
import { PROJECT_STATUSES, isProjectStatus, projectStatusLabel, type ProjectStatus } from "@/lib/projects/input";
import { statusTone } from "./status-tone";

export const PROJECT_FILTERS = PROJECT_STATUSES.map((s) => ({ key: s, label: projectStatusLabel(s), tone: statusTone("project", s) }));

export function parseProjectFilter(v: string | null | undefined): ProjectStatus | null {
  return v && isProjectStatus(v) ? v : null;
}

export function projectFilterHref(f: ProjectStatus | null): string {
  return f ? `/proyectos?f=${f}` : "/proyectos";
}

export type MoneyRow = { status: string; price_amount: number | string | null; currency: string | null };

export type CurrencyTotal = {
  currency: string;
  /** Todo lo que no se canceló. */
  total: number;
  /** En curso, en revisión o entregado: lo que ya se aceptó. */
  sold: number;
  /** En propuesta: todavía no se aceptó. */
  proposed: number;
  count: number;
};

const SOLD = new Set(["in_progress", "review", "delivered"]);
const ORDER = ["ARS", "USD"];

/**
 * Suma por moneda, sin mezclar monedas ni contar los cancelados. Los montos van en centavos
 * para que la suma no arrastre errores de coma flotante.
 */
export function projectTotals(rows: readonly MoneyRow[]): { byCurrency: CurrencyTotal[]; unpriced: number } {
  const cents = new Map<string, { total: number; sold: number; proposed: number; count: number }>();
  let unpriced = 0;
  for (const r of rows) {
    if (r.status === "cancelled") continue;
    const amount = r.price_amount == null ? NaN : Number(r.price_amount);
    if (!Number.isFinite(amount)) {
      unpriced += 1;
      continue;
    }
    const cur = (r.currency ?? "").trim().toUpperCase() || "—";
    const c = Math.round(amount * 100);
    const acc = cents.get(cur) ?? { total: 0, sold: 0, proposed: 0, count: 0 };
    acc.total += c;
    acc.count += 1;
    if (SOLD.has(r.status)) acc.sold += c;
    else if (r.status === "proposal") acc.proposed += c;
    cents.set(cur, acc);
  }
  const rank = (c: string) => (ORDER.includes(c) ? ORDER.indexOf(c) : ORDER.length);
  const byCurrency = [...cents.entries()]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([currency, a]) => ({ currency, total: a.total / 100, sold: a.sold / 100, proposed: a.proposed / 100, count: a.count }));
  return { byCurrency, unpriced };
}

export function countByStatus(rows: readonly { status: string }[]): Record<ProjectStatus, number> {
  const out = Object.fromEntries(PROJECT_STATUSES.map((s) => [s, 0])) as Record<ProjectStatus, number>;
  for (const r of rows) if (isProjectStatus(r.status)) out[r.status] += 1;
  return out;
}

const fmt = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 });

/** "ARS 450.000"; sin precio no se muestra como cero. */
export function priceText(amount: number | string | null, currency: string | null): string | null {
  const n = amount == null ? NaN : Number(amount);
  return Number.isFinite(n) ? `${currency ?? ""} ${fmt.format(n)}`.trim() : null;
}
