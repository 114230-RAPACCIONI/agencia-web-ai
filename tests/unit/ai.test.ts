import { afterEach, describe, expect, it, vi } from "vitest";
import { costUsd } from "@/lib/ai/pricing";
import { findUngrounded } from "@/lib/ai/grounding";
import { callClaudeJson } from "@/lib/ai/claude";

describe("pricing", () => {
  it("calcula el costo por millón de tokens", () => {
    expect(costUsd("claude-opus-5-5", 1_000_000, 1_000_000)).toBe(24);
    expect(costUsd("claude-haiku-5-5", 1000, 1000)).toBeCloseTo(0.0006, 6);
  });
  it("modelo desconocido usa el precio más alto", () => {
    expect(costUsd("modelo-x", 1_000_000, 0)).toBe(5);
  });
});

describe("grounding", () => {
  const src = JSON.stringify({ nombre: "Taller Rivas", telefono: "11 5555-1234", ciudad: "Rosario" });
  it("acepta texto sin datos nuevos", () => {
    expect(findUngrounded("Service y frenos en Rosario. Llamanos al 11 5555-1234.", src)).toEqual([]);
  });
  it("rechaza cifras inventadas", () => {
    expect(findUngrounded("Más de 20 años en el rubro", src).length).toBeGreaterThan(0);
  });
  it("rechaza afirmaciones de trayectoria y garantía", () => {
    expect(findUngrounded("Trabajo con garantía", src).length).toBeGreaterThan(0);
  });
  it("rechaza contactos que no están en los datos", () => {
    expect(findUngrounded("Escribinos a hola@otro.com", src).length).toBeGreaterThan(0);
  });
});

describe("callClaudeJson", () => {
  const env = { ...process.env };
  afterEach(() => {
    process.env = { ...env };
    vi.unstubAllGlobals();
  });
  const args = { system: "s", user: "u", schema: { type: "object" } };
  const ok = (text: string) =>
    new Response(
      JSON.stringify({
        content: [{ type: "text", text }],
        stop_reason: "end_turn",
        usage: { input_tokens: 10, output_tokens: 5 },
      }),
      { status: 200 },
    );

  it("sin API key falla sin llamar a la red", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    await expect(callClaudeJson(args)).rejects.toThrow("ANTHROPIC_API_KEY");
    expect(f).not.toHaveBeenCalled();
  });

  it("devuelve el JSON y el uso", async () => {
    process.env.ANTHROPIC_API_KEY = "test-key";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(ok('{"a":1}')));
    const r = await callClaudeJson(args);
    expect(r.json).toEqual({ a: 1 });
    expect(r.usage).toEqual({ inputTokens: 10, outputTokens: 5 });
  });

  it("reintenta en 5xx y respeta el tope", async () => {
    process.env.ANTHROPIC_API_KEY = "test-key";
    process.env.MAX_AI_RETRIES = "1";
    const f = vi.fn().mockResolvedValue(new Response("{}", { status: 503 }));
    vi.stubGlobal("fetch", f);
    vi.useFakeTimers();
    const p = callClaudeJson(args).catch((e) => e);
    await vi.runAllTimersAsync();
    vi.useRealTimers();
    expect(await p).toBeInstanceOf(Error);
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("no reintenta en 4xx", async () => {
    process.env.ANTHROPIC_API_KEY = "test-key";
    const f = vi.fn().mockResolvedValue(new Response("{}", { status: 400 }));
    vi.stubGlobal("fetch", f);
    await expect(callClaudeJson(args)).rejects.toThrow("400");
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("rechaza un refusal", async () => {
    process.env.ANTHROPIC_API_KEY = "test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ content: [], stop_reason: "refusal" }), { status: 200 }),
      ),
    );
    await expect(callClaudeJson(args)).rejects.toThrow("rechaz");
  });
});
