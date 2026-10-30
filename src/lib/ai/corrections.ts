import { parseDemoContent, type DemoContent } from "@/lib/demos/content";

/** Solo los campos que redacta la IA: sin teléfono, dirección ni nombre (datos personales fuera de las lecciones). */
export type CopyFields = Pick<DemoContent, "tagline" | "about" | "services" | "ctaLabel">;

export function copyFields(raw: unknown): CopyFields {
  const c = parseDemoContent(raw);
  return { tagline: c.tagline, about: c.about, services: c.services, ctaLabel: c.ctaLabel };
}

/** ¿El admin cambió algo respecto del borrador de la IA? */
export function wasEdited(original: CopyFields, final: CopyFields): boolean {
  return JSON.stringify(original) !== JSON.stringify(final);
}

export const REASON_MAX = 500;

export function cleanReason(value: unknown): string | null {
  const r = typeof value === "string" ? value.trim().slice(0, REASON_MAX) : "";
  return r || null;
}

const FIELD_LABEL = {
  tagline: "Bajada",
  about: "Sobre el negocio",
  ctaLabel: "Botón",
  services: "Servicios",
} as const;

export type FieldChange = { label: string; before: string; after: string };

function show(f: CopyFields, key: keyof CopyFields): string {
  return key === "services"
    ? f.services.map((s) => (s.description ? `${s.name}: ${s.description}` : s.name)).join("\n")
    : f[key];
}

/** Campos que cambió el admin, con el texto antes y después. */
export function changedFields(original: CopyFields, final: CopyFields): FieldChange[] {
  return (Object.keys(FIELD_LABEL) as (keyof CopyFields)[])
    .map((k) => ({ label: FIELD_LABEL[k], before: show(original, k), after: show(final, k) }))
    .filter((c) => c.before !== c.after);
}

export type WeekRate = { week: string; total: number; untouched: number };

/** Lunes (UTC) de la semana de una fecha, como YYYY-MM-DD. */
function weekStart(iso: string): string {
  const d = new Date(iso);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/** Textos de IA aprobados sin edición, por semana (más reciente primero). */
export function weeklyRates(rows: { created_at: string; edited: boolean }[]): WeekRate[] {
  const byWeek = new Map<string, WeekRate>();
  for (const r of rows) {
    const week = weekStart(r.created_at);
    const w = byWeek.get(week) ?? { week, total: 0, untouched: 0 };
    w.total += 1;
    if (!r.edited) w.untouched += 1;
    byWeek.set(week, w);
  }
  return [...byWeek.values()].sort((a, b) => b.week.localeCompare(a.week));
}
