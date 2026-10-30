import { beforeEach, describe, expect, it, vi } from "vitest";

const { callClaudeJson } = vi.hoisted(() => ({ callClaudeJson: vi.fn() }));
vi.mock("@/lib/ai/claude", async (orig) => ({ ...(await orig<typeof import("@/lib/ai/claude")>()), callClaudeJson }));
vi.mock("@/lib/ai/budget", () => ({ assertBudget: vi.fn(), recordUsage: vi.fn(async () => 0.01) }));
vi.mock("@/lib/ai/config", () => ({ aiConfig: () => ({ simulated: false }) }));

import { generateDesignSpec } from "@/lib/ai/demo-art";

const lead = { id: "l1", business_name: "Taller Sur", category: "tecnología", city: "Rosario", region: "Santa Fe", address: null, phone: null };
const usage = { inputTokens: 1, outputTokens: 1 };
const good = {
  palette: { bg: "#101418", surface: "#1a2128", ink: "#f2f5f7", accent: "#3fb6a8" },
  fontPair: "mono-technical",
  hero: "giant-type",
  motif: "grid",
  chapters: [
    { kind: "hero", scroll: "reveal" },
    { kind: "services-board", scroll: "stagger" },
    { kind: "about-story", scroll: "parallax-layer" },
    { kind: "contact-cta", scroll: "reveal" },
  ],
};

describe("generateDesignSpec", () => {
  beforeEach(() => callClaudeJson.mockReset());

  it("devuelve el spec válido", async () => {
    callClaudeJson.mockResolvedValueOnce({ json: good, usage, model: "m" });
    const r = await generateDesignSpec({} as never, lead);
    expect(r.spec.fontPair).toBe("mono-technical");
    expect(callClaudeJson).toHaveBeenCalledTimes(1);
  });

  it("reintenta con el motivo si el primero rompe una regla", async () => {
    const bad = { ...good, palette: { ...good.palette, ink: "#202830" } };
    callClaudeJson.mockResolvedValueOnce({ json: bad, usage, model: "m" });
    callClaudeJson.mockResolvedValueOnce({ json: good, usage, model: "m" });
    await generateDesignSpec({} as never, lead);
    expect(callClaudeJson.mock.calls[1][0].user).toContain("Contraste");
  });

  it("falla si el segundo intento también es inválido", async () => {
    callClaudeJson.mockResolvedValue({ json: { ...good, chapters: [] }, usage, model: "m" });
    await expect(generateDesignSpec({} as never, lead)).rejects.toThrow(/validación/);
  });
});
