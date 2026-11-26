/** Escalas de los gráficos del panel (SVG propio). Todo puro para poder testearlo. */

/** Redondea hacia arriba a 1, 2, 2.5 o 5 por potencia de 10, para ejes que se leen fácil. */
export function niceMax(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1;
  const exp = Math.floor(Math.log10(value));
  const base = 10 ** exp;
  const f = value / base;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * base;
}

/** Escala lineal acotada: lo que cae fuera del dominio queda en el borde. */
export function linearScale(domain: [number, number], range: [number, number]) {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0;
  return (v: number) => {
    if (span === 0 || !Number.isFinite(v)) return r0;
    const t = Math.min(1, Math.max(0, (v - d0) / span));
    return r0 + t * (r1 - r0);
  };
}

export type Segment<K extends string = string> = {
  key: K;
  value: number;
  /** Ancho en % del total, con el redondeo repartido para que sume exactamente 100. */
  pct: number;
  /** Comienzo en % desde la izquierda. */
  start: number;
};

/**
 * Reparte una barra apilada. Un segmento con valor > 0 nunca baja de `minPct`, para que
 * un estado con 1 prospecto no desaparezca al lado de uno con 400. Los vacíos no ocupan lugar.
 */
export function stackSegments<K extends string>(
  items: readonly { key: K; value: number }[],
  minPct = 1.5,
): Segment<K>[] {
  const clean = items.map((i) => ({ key: i.key, value: Math.max(0, Number.isFinite(i.value) ? i.value : 0) }));
  const total = clean.reduce((s, i) => s + i.value, 0);
  if (total === 0) return clean.map((i) => ({ ...i, pct: 0, start: 0 }));

  const raw = clean.map((i) => (i.value === 0 ? 0 : (i.value / total) * 100));
  const small = raw.filter((p) => p > 0 && p < minPct);
  const boosted = small.length * minPct;
  const bigTotal = raw.filter((p) => p >= minPct).reduce((s, p) => s + p, 0);
  const scaled = raw.map((p) => {
    if (p === 0) return 0;
    if (p < minPct) return minPct;
    return bigTotal === 0 ? p : (p / bigTotal) * (100 - boosted);
  });

  const rounded = scaled.map((p) => Math.round(p * 10) / 10);
  const drift = Math.round((100 - rounded.reduce((s, p) => s + p, 0)) * 10) / 10;
  if (drift !== 0) {
    const biggest = rounded.indexOf(Math.max(...rounded));
    rounded[biggest] = Math.round((rounded[biggest] + drift) * 10) / 10;
  }

  let start = 0;
  return clean.map((i, idx) => {
    const seg = { key: i.key, value: i.value, pct: rounded[idx], start: Math.round(start * 10) / 10 };
    start += rounded[idx];
    return seg;
  });
}

export type FunnelBar<K extends string = string> = {
  key: K;
  label: string;
  count: number;
  /** Ancho relativo a la primera etapa, de 0 a 1. */
  width: number;
  /** Proporción que pasó desde la etapa anterior; null si la anterior es 0. */
  rate: number | null;
  /** Cuántos se perdieron desde la etapa anterior. */
  lost: number;
  worst: boolean;
};

/** Barras del embudo relativas a la primera etapa. `worst` viene de `summarize` (funnel.ts). */
export function funnelBars<K extends string>(
  stages: readonly { key: K; label: string; count: number; rate: number | null }[],
  worst: K | null,
): FunnelBar<K>[] {
  const top = stages[0]?.count ?? 0;
  return stages.map((s, i) => {
    const prev = i === 0 ? null : stages[i - 1].count;
    return {
      key: s.key,
      label: s.label,
      count: s.count,
      width: top > 0 ? Math.min(1, s.count / top) : 0,
      rate: s.rate,
      lost: prev === null ? 0 : Math.max(0, prev - s.count),
      worst: worst !== null && s.key === worst,
    };
  });
}

/** Cuántos escalones de la rampa del score se encienden (score de 0 a `max`). */
export function scoreSteps(score: number | null | undefined, max = 100, steps = 5): number {
  if (score == null || !Number.isFinite(score) || score <= 0) return 0;
  return Math.min(steps, Math.max(1, Math.ceil((Math.min(score, max) / max) * steps)));
}
