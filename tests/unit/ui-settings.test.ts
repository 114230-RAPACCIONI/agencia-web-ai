import { describe, expect, it } from "vitest";
import { aiBudget, monthStartUtc, usd } from "@/lib/ui/settings";

const row = (purpose: string, cost: number, at: string) => ({ purpose, cost_usd: cost, created_at: at });

describe("aiBudget", () => {
  const now = Date.parse("2026-11-11T00:00:00Z"); // 10 días de 30

  it("suma el mes en curso, aparte el mes pasado, y agrupa por uso", () => {
    const b = aiBudget(20, [
      row("demo_art", 2, "2026-11-02T10:00:00Z"),
      row("demo_copy", 0.5, "2026-11-05T10:00:00Z"),
      row("demo_copy", 0.5, "2026-11-10T10:00:00Z"),
      row("demo_copy", 9, "2026-10-31T23:59:00Z"),
      row("demo_copy", 50, "2026-09-15T10:00:00Z"),
    ], now);
    expect(b.spent).toBe(3);
    expect(b.lastMonth).toBe(9);
    expect(b.remaining).toBe(17);
    expect(b.ratio).toBeCloseTo(0.15);
    expect(b.reached).toBe(false);
    expect(b.byPurpose).toEqual([
      { purpose: "demo_art", label: "Diseño de las demos", count: 1, cost: 2 },
      { purpose: "demo_copy", label: "Textos de las demos", count: 2, cost: 1 },
    ]);
  });

  it("proyecta el cierre al ritmo actual y avisa cuándo se llega al tope", () => {
    const b = aiBudget("10", [row("demo_art", 5, "2026-11-03T00:00:00Z")], now);
    expect(b.projected).toBeCloseTo(15);
    // 5 USD en 10 días: los otros 5 llegan en 10 días más.
    expect(b.capAt).toBe(Date.parse("2026-11-21T00:00:00Z"));
    expect(b.resetAt).toBe(Date.parse("2026-12-01T00:00:00Z"));
  });

  it("no proyecta en los primeros días ni sin gasto, y marca el tope alcanzado", () => {
    const early = Date.parse("2026-11-01T20:00:00Z");
    expect(aiBudget(20, [row("demo_art", 1, "2026-11-01T10:00:00Z")], early).projected).toBeNull();
    expect(aiBudget(20, [], now).projected).toBeNull();
    const full = aiBudget(4, [row("demo_art", 4, "2026-11-02T00:00:00Z")], now);
    expect(full).toMatchObject({ reached: true, remaining: 0, ratio: 1, capAt: null });
    expect(aiBudget(0, [], now)).toMatchObject({ reached: true, ratio: 1 });
  });

  it("el mes es UTC, igual que el corte del presupuesto", () => {
    expect(monthStartUtc(Date.parse("2026-12-01T01:00:00-03:00"))).toBe(Date.parse("2026-12-01T00:00:00Z"));
    expect(monthStartUtc(Date.parse("2026-01-15T00:00:00Z"), -1)).toBe(Date.parse("2025-12-01T00:00:00Z"));
  });

  it("formatea en dólares con dos decimales", () => {
    expect(usd(7.4)).toBe("USD 7,40");
    expect(usd(1234.5)).toBe("USD 1.234,50");
  });
});
