/** Ajustes: cuánto se gastó de IA este mes contra el tope. Puro: "ahora" llega de afuera. */

/** Para qué se usó la IA (`ai_usage.purpose`). */
export const PURPOSE_LABEL: Record<string, string> = {
  demo_copy: "Textos de las demos",
  demo_copy_humanize: "Repaso de los textos",
  demo_art: "Diseño de las demos",
};

/** El mes va en UTC, igual que el corte de `assertBudget` (src/lib/ai/budget.ts). */
export function monthStartUtc(now: number, offset = 0): number {
  const d = new Date(now);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + offset, 1);
}

export type UsageRow = { purpose: string; cost_usd: number | string; created_at: string };

export type PurposeUse = { purpose: string; label: string; count: number; cost: number };

export type AiBudget = {
  budget: number;
  spent: number;
  lastMonth: number;
  remaining: number;
  /** Gasto sobre tope, de 0 a 1 (acotado). */
  ratio: number;
  reached: boolean;
  /** Cierre del mes al ritmo actual. Null con menos de 2 días de mes o sin gasto. */
  projected: number | null;
  /** Cuándo se llega al tope al ritmo actual, si es antes de fin de mes. */
  capAt: number | null;
  /** Cuándo vuelve a cero (primer día del mes que viene, UTC). */
  resetAt: number;
  byPurpose: PurposeUse[];
};

const DAY = 86_400_000;

export function aiBudget(budgetRaw: number | string | null | undefined, rows: readonly UsageRow[], now: number): AiBudget {
  const budget = Math.max(0, Number(budgetRaw ?? 0) || 0);
  const start = monthStartUtc(now);
  const prev = monthStartUtc(now, -1);
  const resetAt = monthStartUtc(now, 1);
  let spent = 0;
  let lastMonth = 0;
  const purposes = new Map<string, PurposeUse>();
  for (const r of rows) {
    const at = Date.parse(r.created_at);
    const cost = Number(r.cost_usd);
    if (Number.isNaN(at) || !Number.isFinite(cost)) continue;
    if (at >= start && at < resetAt) {
      spent += cost;
      const p = purposes.get(r.purpose) ?? { purpose: r.purpose, label: PURPOSE_LABEL[r.purpose] ?? r.purpose, count: 0, cost: 0 };
      p.count += 1;
      p.cost += cost;
      purposes.set(r.purpose, p);
    } else if (at >= prev && at < start) lastMonth += cost;
  }
  const elapsed = now - start;
  const reached = spent >= budget;
  const pace = elapsed >= 2 * DAY && spent > 0 ? spent / elapsed : null;
  const projected = pace === null ? null : pace * (resetAt - start);
  const capIn = pace === null || reached ? null : (budget - spent) / pace;
  return {
    budget,
    spent,
    lastMonth,
    remaining: Math.max(0, budget - spent),
    ratio: budget > 0 ? Math.min(1, spent / budget) : 1,
    reached,
    projected,
    capAt: capIn !== null && now + capIn < resetAt ? now + capIn : null,
    resetAt,
    byPurpose: [...purposes.values()].sort((a, b) => b.cost - a.cost),
  };
}

const usdFmt = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function usd(n: number): string {
  return `USD ${usdFmt.format(n)}`;
}
