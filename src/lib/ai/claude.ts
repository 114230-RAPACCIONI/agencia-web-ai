import { aiConfig } from "./config";

export class AiError extends Error {
  constructor(
    message: string,
    readonly retryable = false,
  ) {
    super(message);
    this.name = "AiError";
  }
}

export type ClaudeUsage = { inputTokens: number; outputTokens: number };

type MessagesResponse = {
  content?: { type: string; text?: string }[];
  stop_reason?: string;
  usage?: { input_tokens?: number; output_tokens?: number };
};

const API_URL = "https://api.anthropic.com/v1/messages";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Llama a la API de Claude con salida JSON validada por esquema.
 * Sin herramientas: el modelo solo devuelve datos. Timeout y reintentos acotados.
 */
export async function callClaudeJson(args: {
  system: string;
  user: string;
  schema: Record<string, unknown>;
  maxTokens?: number;
}): Promise<{ json: unknown; usage: ClaudeUsage; model: string }> {
  const cfg = aiConfig();
  if (!cfg.apiKey) throw new AiError("Falta ANTHROPIC_API_KEY.");

  const body = JSON.stringify({
    model: cfg.model,
    max_tokens: args.maxTokens ?? 8000,
    system: args.system,
    messages: [{ role: "user", content: args.user }],
    output_config: {
      effort: "medium",
      format: { type: "json_schema", schema: args.schema },
    },
  });

  let lastError: AiError = new AiError("Error desconocido de la API.");
  for (let attempt = 0; attempt <= cfg.maxRetries; attempt++) {
    if (attempt > 0) await sleep(Math.min(1000 * 2 ** (attempt - 1), 8000));
    let res: Response;
    try {
      res = await fetch(API_URL, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": cfg.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body,
        signal: AbortSignal.timeout(cfg.timeoutMs),
      });
    } catch {
      lastError = new AiError("No se pudo conectar con la API (red o timeout).", true);
      continue;
    }

    if (res.status === 429 || res.status >= 500) {
      lastError = new AiError(`La API respondió ${res.status}.`, true);
      const wait = Number(res.headers.get("retry-after"));
      if (Number.isFinite(wait) && wait > 0 && wait <= 20) await sleep(wait * 1000);
      continue;
    }
    if (!res.ok) {
      // 4xx: no se reintenta. No se devuelve el cuerpo crudo para no filtrar datos al navegador.
      throw new AiError(`La API rechazó el pedido (${res.status}).`);
    }

    const data = (await res.json()) as MessagesResponse;
    if (data.stop_reason === "refusal") throw new AiError("El modelo rechazó el pedido.");
    if (data.stop_reason === "max_tokens") throw new AiError("La respuesta se cortó (max_tokens).");
    const text = data.content?.find((b) => b.type === "text")?.text;
    if (!text) throw new AiError("Respuesta vacía de la API.");
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      throw new AiError("La respuesta no es JSON válido.");
    }
    return {
      json,
      usage: {
        inputTokens: data.usage?.input_tokens ?? 0,
        outputTokens: data.usage?.output_tokens ?? 0,
      },
      model: cfg.model,
    };
  }
  throw lastError;
}
