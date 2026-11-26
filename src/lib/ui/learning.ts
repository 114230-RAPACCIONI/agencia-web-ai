/** Aprendizaje: pestañas, el antes y después palabra por palabra y la tasa semanal. Puro. */
import type { WeekRate } from "@/lib/ai/corrections";

/** El mismo tope que aplica `createLesson` en aprendizaje/actions.ts. */
export const MAX_ACTIVE_LESSONS = 20;

export const LEARNING_TABS = [
  { key: "correcciones", label: "Correcciones sin revisar" },
  { key: "reglas", label: "Reglas" },
] as const;

export type LearningTab = (typeof LEARNING_TABS)[number]["key"];

export function parseLearningTab(v: string | null | undefined): LearningTab | null {
  return LEARNING_TABS.find((t) => t.key === v)?.key ?? null;
}

export function learningTabHref(tab: LearningTab): string {
  return `/aprendizaje?tab=${tab}`;
}

export type DiffPart = { text: string; changed: boolean };

/** Más que esto (palabras antes × después) no se compara palabra por palabra: se marca entero. */
const MAX_CELLS = 250_000;

/** Si comparten menos que esta parte de las palabras, el campo se marca entero como cambiado. */
const MIN_SHARED = 0.4;

const words = (s: string) => s.match(/\S+\s*/g) ?? [];

function whole(before: string, after: string): { before: DiffPart[]; after: DiffPart[] } {
  return {
    before: before.trim() ? [{ text: before, changed: true }] : [],
    after: after.trim() ? [{ text: after, changed: true }] : [],
  };
}

function merge(parts: DiffPart[]): DiffPart[] {
  const out: DiffPart[] = [];
  for (const p of parts) {
    const last = out[out.length - 1];
    if (last && last.changed === p.changed) last.text += p.text;
    else out.push({ ...p });
  }
  return out;
}

/**
 * Qué palabras sacó y cuáles puso el admin. Compara por palabra (sin el espacio que le sigue)
 * con la subsecuencia común más larga; lo que no está en ella es lo cambiado.
 */
export function wordDiff(before: string, after: string): { before: DiffPart[]; after: DiffPart[] } {
  const a = words(before);
  const b = words(after);
  if (!a.length || !b.length || a.length * b.length > MAX_CELLS) return whole(before, after);
  const key = (w: string) => w.trimEnd();
  const n = a.length;
  const m = b.length;
  const lcs = new Uint32Array((n + 1) * (m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      lcs[i * (m + 1) + j] =
        key(a[i]) === key(b[j]) ? lcs[(i + 1) * (m + 1) + j + 1] + 1 : Math.max(lcs[(i + 1) * (m + 1) + j], lcs[i * (m + 1) + j + 1]);

  const pa: DiffPart[] = [];
  const pb: DiffPart[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (key(a[i]) === key(b[j])) {
      pa.push({ text: a[i++], changed: false });
      pb.push({ text: b[j++], changed: false });
    } else if (lcs[(i + 1) * (m + 1) + j] >= lcs[i * (m + 1) + j + 1]) pa.push({ text: a[i++], changed: true });
    else pb.push({ text: b[j++], changed: true });
  }
  while (i < n) pa.push({ text: a[i++], changed: true });
  while (j < m) pb.push({ text: b[j++], changed: true });
  // Un texto reescrito comparte palabras sueltas ("en", "la") por azar: marcarlas como iguales confunde.
  if (lcs[0] < MIN_SHARED * Math.max(n, m)) return whole(before, after);
  return { before: merge(pa), after: merge(pb) };
}

export type WeekBar = { week: string; total: number; untouched: number; pct: number | null };

/** Lunes (UTC) de la semana de `now`, como en `weeklyRates`. */
function mondayUtc(now: number): Date {
  const d = new Date(now);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d;
}

/** Las últimas `n` semanas hasta la actual, de la más vieja a la más nueva; sin textos, `pct` es null. */
export function weekBars(rates: readonly WeekRate[], now: number, n = 8): WeekBar[] {
  const byWeek = new Map(rates.map((r) => [r.week, r]));
  const start = mondayUtc(now);
  return Array.from({ length: n }, (_, k) => {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() - 7 * (n - 1 - k));
    const week = d.toISOString().slice(0, 10);
    const r = byWeek.get(week);
    const total = r?.total ?? 0;
    const untouched = r?.untouched ?? 0;
    return { week, total, untouched, pct: total ? Math.round((untouched / total) * 100) : null };
  });
}
