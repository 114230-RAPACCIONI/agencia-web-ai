/** Etapas del embudo en orden. "Reunión" solo cuenta si el admin la registró (o hay venta): no se estima. */
export const FUNNEL_STAGES = [
  { key: "found", label: "Encontrados" },
  { key: "contactable", label: "Contactables" },
  { key: "approved", label: "Mensaje aprobado" },
  { key: "sent", label: "Enviados" },
  { key: "demo_opened", label: "Demo abierta" },
  { key: "replied", label: "Respuesta" },
  { key: "meeting", label: "Reunión" },
  { key: "won", label: "Venta" },
] as const;

export type StageKey = (typeof FUNNEL_STAGES)[number]["key"];

/** Fila de `funnel_by` (migración 20261101100000). */
export type FunnelRow = { key: string; label: string } & Record<StageKey, number>;

export const DIMENSIONS = {
  campaign: "Campaña",
  category: "Rubro",
  template: "Plantilla",
  variant: "Versión de mensaje",
} as const;
export type Dimension = keyof typeof DIMENSIONS;

export function parseDimension(value: unknown): Dimension {
  return typeof value === "string" && value in DIMENSIONS ? (value as Dimension) : "campaign";
}

/** Debajo de esto el porcentaje no dice nada: se avisa en pantalla. */
export const MIN_SAMPLE = 30;

export type StageStat = {
  key: StageKey;
  label: string;
  count: number;
  /** % sobre la etapa anterior; null si la anterior es 0 (no hay base). */
  rate: number | null;
};

export type FunnelSummary = {
  key: string;
  label: string;
  stages: StageStat[];
  /** Etapa con mayor caída sobre su etapa anterior (solo con base ≥ MIN_SAMPLE). */
  worst: StageKey | null;
  smallSample: boolean;
};

/** Convierte una fila en etapas con % entre etapas y marca la mayor caída. */
export function summarize(row: FunnelRow): FunnelSummary {
  const stages: StageStat[] = FUNNEL_STAGES.map((s, i) => {
    const count = row[s.key] ?? 0;
    const prev = i === 0 ? null : (row[FUNNEL_STAGES[i - 1].key] ?? 0);
    return { key: s.key, label: s.label, count, rate: prev === null || prev === 0 ? null : count / prev };
  });

  let worst: StageKey | null = null;
  let lowest = Infinity;
  stages.forEach((s, i) => {
    if (i === 0 || s.rate === null) return;
    const prev = stages[i - 1].count;
    if (prev < MIN_SAMPLE) return;
    if (s.rate < lowest) {
      lowest = s.rate;
      worst = s.key;
    }
  });

  return { key: row.key, label: row.label, stages, worst, smallSample: row.found < MIN_SAMPLE };
}

/** Normaliza lo que devuelve la base (bigint puede llegar como string) a números. */
export function parseFunnelRows(raw: unknown): FunnelRow[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((r) => {
    const o = (r ?? {}) as Record<string, unknown>;
    const n = (k: string) => Math.max(0, Number(o[k]) || 0);
    return {
      key: String(o.key ?? ""),
      label: String(o.label ?? o.key ?? ""),
      found: n("found"),
      contactable: n("contactable"),
      approved: n("approved"),
      sent: n("sent"),
      demo_opened: n("demo_opened"),
      replied: n("replied"),
      meeting: n("meeting"),
      won: n("won"),
    };
  });
}

export function formatRate(rate: number | null): string {
  return rate === null ? "—" : `${(rate * 100).toFixed(rate < 0.1 ? 1 : 0).replace(".", ",")} %`;
}

/** Inicio de la ventana en ISO; undefined = sin límite. */
export function sinceFor(days: number | null, now: number = Date.now()): string | undefined {
  return days ? new Date(now - days * 86_400_000).toISOString() : undefined;
}
