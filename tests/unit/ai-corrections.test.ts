import { describe, expect, it } from "vitest";
import { changedFields, cleanReason, copyFields, wasEdited } from "@/lib/ai/corrections";

const base = {
  businessName: "Peluquería Sol",
  phone: "11 5555-1234",
  address: "Calle 123",
  tagline: "Cortes en Rosario",
  about: "Atendemos con turno.",
  ctaLabel: "Llamar",
  services: [{ name: "Corte", description: "Corte y peinado" }],
};

describe("corrections", () => {
  it("copyFields deja solo los campos redactados por la IA", () => {
    const f = copyFields(base);
    expect(Object.keys(f).sort()).toEqual(["about", "ctaLabel", "services", "tagline"]);
    expect(JSON.stringify(f)).not.toContain("5555");
  });
  it("detecta si hubo edición", () => {
    const original = copyFields(base);
    expect(wasEdited(original, copyFields(base))).toBe(false);
    expect(wasEdited(original, copyFields({ ...base, about: "Otro texto." }))).toBe(true);
  });
  it("lista los campos cambiados con antes y después", () => {
    const original = copyFields(base);
    const final = copyFields({ ...base, about: "Otro texto.", ctaLabel: "Llamar" });
    expect(changedFields(original, final)).toEqual([
      { label: "Sobre el negocio", before: "Atendemos con turno.", after: "Otro texto." },
    ]);
  });
  it("cleanReason recorta, limita y vacía a null", () => {
    expect(cleanReason("  no inventes  ")).toBe("no inventes");
    expect(cleanReason("   ")).toBeNull();
    expect(cleanReason(null)).toBeNull();
    expect(cleanReason("x".repeat(900))).toHaveLength(500);
  });
});

describe("weeklyRates", () => {
  it("agrupa por semana (lunes) y cuenta los no editados", async () => {
    const { weeklyRates } = await import("@/lib/ai/corrections");
    const r = weeklyRates([
      { created_at: "2026-10-26T10:00:00Z", edited: false },
      { created_at: "2026-10-25T10:00:00Z", edited: true },
      { created_at: "2026-10-20T10:00:00Z", edited: false },
    ]);
    expect(r).toEqual([
      { week: "2026-10-26", total: 1, untouched: 1 },
      { week: "2026-10-19", total: 2, untouched: 1 },
    ]);
  });
});
