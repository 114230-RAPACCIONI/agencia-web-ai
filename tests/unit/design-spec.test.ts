import { describe, expect, it } from "vitest";
import { contrast, parseDesignSpec } from "@/lib/demos/design-spec";

const good = {
  palette: { bg: "#eef0f3", surface: "#e2e5ea", ink: "#0b0c0e", accent: "#1f2de6" },
  fontPair: "neutral-swiss",
  hero: "split",
  motif: "grid",
  chapters: [
    { kind: "hero", scroll: "parallax-layer" },
    { kind: "statement", scroll: "reveal" },
    { kind: "services-steps", scroll: "pin-steps" },
    { kind: "about-story", scroll: "color-shift" },
    { kind: "contact-cta", scroll: "reveal" },
  ],
};

describe("parseDesignSpec", () => {
  it("acepta un spec válido", () => {
    expect(parseDesignSpec(good).ok).toBe(true);
  });
  it("rechaza contraste bajo y colores que no son hex", () => {
    const low = { ...good, palette: { ...good.palette, ink: "#999999" } };
    expect(parseDesignSpec(low)).toMatchObject({ ok: false });
    const css = { ...good, palette: { ...good.palette, bg: "red" } };
    expect(parseDesignSpec(css)).toMatchObject({ ok: false });
  });
  it("rechaza valores fuera de las listas (nada de texto libre ni código)", () => {
    expect(parseDesignSpec({ ...good, fontPair: "Comic Sans" }).ok).toBe(false);
    expect(parseDesignSpec({ ...good, motif: "<script>" }).ok).toBe(false);
  });
  it("exige portada primero, contacto último y una sola sección fija", () => {
    const c = good.chapters;
    expect(parseDesignSpec({ ...good, chapters: [c[1], c[0], ...c.slice(2)] }).ok).toBe(false);
    expect(parseDesignSpec({ ...good, chapters: c.slice(0, 3) }).ok).toBe(false);
    const two = c.map((x, i) => (i === 1 ? { ...x, scroll: "pin-steps" } : x));
    expect(parseDesignSpec({ ...good, chapters: two }).ok).toBe(false);
  });
  it("calcula el contraste WCAG", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 0);
  });
  it("basura devuelve error, no excepción", () => {
    expect(parseDesignSpec(null).ok).toBe(false);
    expect(parseDesignSpec("x").ok).toBe(false);
  });
});
