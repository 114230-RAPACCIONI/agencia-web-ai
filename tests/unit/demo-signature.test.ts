import { describe, expect, it } from "vitest";
import { checkMeta, clashes, colorDistance, pageFitsLead, similarity, suggestKey, type CustomPageMeta, type PageSignature } from "@/lib/demos/signature";
import { computeScore } from "@/lib/leads/score";

const sig = (o: Partial<PageSignature> = {}): PageSignature => ({
  headingFont: "Fraunces",
  bodyFont: "Inter",
  palette: { bg: "#f4efe6", ink: "#1f1b16", accent: "#a8481f" },
  hero: "type-behind-subject",
  heroNote: "Nombre gigante detrás del producto recortado.",
  motif: "humo",
  sections: ["hero", "menu", "location", "contact"],
  imagery: "generated",
  ...o,
});
const meta = (key: string, o: Partial<PageSignature> = {}, extra: Partial<CustomPageMeta> = {}): CustomPageMeta => ({
  key,
  business: "Negocio",
  category: "cafetería",
  city: "Rosario",
  signature: sig(o),
  ...extra,
});
const other: Partial<PageSignature> = {
  headingFont: "Archivo Black",
  bodyFont: "IBM Plex Sans",
  palette: { bg: "#101418", ink: "#f2f2f2", accent: "#3fb0ff" },
  hero: "split-image",
  motif: "grilla",
  sections: ["hero", "gallery", "contact"],
};

describe("firmas de páginas a medida", () => {
  it("colorDistance: mismo color 0, colores opuestos lejos", () => {
    expect(colorDistance("#a8481f", "#a8481f")).toBe(0);
    expect(colorDistance("#a8481f", "#a9491f")).toBeLessThan(2);
    expect(colorDistance("#000000", "#ffffff")).toBeGreaterThan(90);
  });

  it("la misma página con otros colores sigue siendo la misma", () => {
    const recolored = sig({ palette: { bg: "#101418", ink: "#f2f2f2", accent: "#3fb0ff" } });
    const s = similarity(sig(), recolored);
    expect(s.score).toBe(11);
    expect(s.shared).not.toContain("color de acento");
    expect(clashes([meta("a-v1"), meta("b-v1", recolored)])).toHaveLength(1);
  });

  it("dos páginas distintas no chocan", () => {
    expect(similarity(sig(), sig(other)).score).toBe(0);
    expect(clashes([meta("a-v1"), meta("b-v1", other)])).toEqual([]);
  });

  it("compartir solo la tipografía de titular se permite; contra una vendida, no", () => {
    const shareFont = { ...other, headingFont: "fraunces" };
    expect(similarity(sig(), sig(shareFont)).score).toBe(3);
    expect(clashes([meta("a-v1"), meta("b-v1", shareFont)])).toEqual([]);
    const sold = clashes([meta("a-v1", {}, { sold: "2026-01-10" }), meta("b-v1", shareFont)]);
    expect(sold).toHaveLength(1);
    expect(sold[0]).toContain("tipografía de titulares");
  });

  it("versiones de la misma página no se comparan entre sí", () => {
    expect(clashes([meta("lumbre-v1"), meta("lumbre-v2")])).toEqual([]);
  });

  it("checkMeta acepta una entrada bien formada y marca los errores", () => {
    expect(checkMeta(meta("cafe-lumbre-v1"))).toEqual([]);
    expect(checkMeta(meta("Cafe Lumbre"))).toHaveLength(1);
    expect(checkMeta(meta("x-v1", { palette: { bg: "red", ink: "#000000", accent: "#ffffff" } }))).toHaveLength(1);
    expect(checkMeta(meta("x-v1", { sections: ["menu", "contact"] }))).toHaveLength(1);
    expect(checkMeta(meta("x-v1", { sections: ["hero", "menu", "menu", "contact"] }))).toHaveLength(1);
    expect(checkMeta(meta("x-v1", { motif: " " }))).toHaveLength(1);
    expect(checkMeta(meta("x-v1", {}, { sold: "10/01/2026" }))).toHaveLength(1);
  });

  it("suggestKey arma una clave válida desde el nombre", () => {
    expect(suggestKey("Peluquería Lumbre")).toBe("peluqueria-lumbre-v1");
    expect(suggestKey("¡¡!!")).toBe("demo-v1");
    expect(checkMeta(meta(suggestKey("Café & Bar «El Molino» de Santa Rosa de Calamuchita")))).toEqual([]);
  });

  it("pageFitsLead compara el negocio sin tildes ni mayúsculas", () => {
    const m = meta("x-v1", {}, { business: "Café Lumbre" });
    expect(pageFitsLead(m, "cafe lumbre")).toBe(true);
    expect(pageFitsLead(m, "Café Bruma")).toBe(false);
  });

  it("el rubro ya no suma puntos al lead", () => {
    const l = { city: "Rosario", address: null, phone: "1", email: null, has_website: false };
    expect(computeScore({ ...l, category: "Barbería" })).toBe(computeScore({ ...l, category: "veterinaria" }));
  });
});
