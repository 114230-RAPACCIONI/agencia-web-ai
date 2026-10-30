/** USD por millón de tokens (entrada, salida). Precios de lista de la API. */
const PRICES: Record<string, [number, number]> = {
  "claude-opus-5-5": [4, 20],
  "claude-opus-5": [5, 25],
  "claude-sonnet-5-5": [2, 10],
  "claude-sonnet-5": [2, 10],
  "claude-haiku-5-5": [0.1, 0.5],
};
/** Modelo desconocido: se cobra al precio más alto de la tabla para no subestimar el gasto. */
const FALLBACK: [number, number] = [5, 25];

export function costUsd(model: string, inputTokens: number, outputTokens: number): number {
  const [pin, pout] = PRICES[model] ?? FALLBACK;
  const cost = (inputTokens * pin + outputTokens * pout) / 1_000_000;
  return Math.round(cost * 1_000_000) / 1_000_000;
}
