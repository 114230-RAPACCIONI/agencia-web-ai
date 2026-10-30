/** Configuración de IA. Solo servidor: nunca importar desde un componente de cliente. */
export function aiConfig() {
  const key = process.env.ANTHROPIC_API_KEY?.trim() || null;
  const retries = Number.parseInt(process.env.MAX_AI_RETRIES ?? "", 10);
  return {
    apiKey: key,
    simulated: !key,
    model: process.env.ANTHROPIC_MODEL?.trim() || "claude-opus-5-5",
    maxRetries: Number.isInteger(retries) && retries >= 0 && retries <= 5 ? retries : 2,
    timeoutMs: 90_000,
  };
}
