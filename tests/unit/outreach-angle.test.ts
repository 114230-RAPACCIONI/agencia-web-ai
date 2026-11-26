import { describe, expect, it } from "vitest";
import { angleFor } from "@/lib/outreach/angle";
import { bodyProblem, defaultBody, VARIANTS } from "@/lib/outreach/message";

const v = (value: unknown, confidence = "verified") => ({ value, confidence });
const profile = (over: Record<string, unknown> = {}, signals: Record<string, unknown> = {}) => ({
  https: v(true),
  responsive: v(true),
  sitemap_lastmod: v(null, "invalid"),
  signals: { google_ads: v(false), meta_pixel: v(false), schema_markup: v(true), ...signals },
  ...over,
});
const now = new Date("2026-11-25T12:00:00Z");

describe("angleFor", () => {
  it("sin web o sin análisis no hay ángulo", () => {
    expect(angleFor(false, profile({ responsive: v(false) }), now)).toBeNull();
    expect(angleFor(null, profile({ responsive: v(false) }), now)).toBeNull();
    expect(angleFor(true, null, now)).toBeNull();
    expect(angleFor(true, profile(), now)).toBeNull();
  });

  it("solo usa señales verificadas", () => {
    expect(angleFor(true, profile({ responsive: v(false, "guess"), https: v(false, "guess") }), now)).toBeNull();
    expect(angleFor(true, profile({}, { google_ads: v(true, "guess") }), now)).toBeNull();
  });

  it("elige el más fuerte: celular, después HTTPS, abandono y publicidad", () => {
    const all = profile({ responsive: v(false), https: v(false), sitemap_lastmod: v(2019) }, { meta_pixel: v(true) });
    expect(angleFor(true, all, now)?.code).toBe("responsive");
    expect(angleFor(true, profile({ https: v(false), sitemap_lastmod: v(2019) }), now)?.code).toBe("https");
    expect(angleFor(true, profile({}, { meta_pixel: v(true) }), now)?.code).toBe("advertising");
  });

  it("el abandono muestra el año que declara el sitemap y exige 3 años", () => {
    expect(angleFor(true, profile({ sitemap_lastmod: v(2021) }), now)).toEqual({
      code: "stale",
      line: "La última actualización que registra su sitio es de 2021.",
    });
    expect(angleFor(true, profile({ sitemap_lastmod: v(2024) }), now)).toBeNull();
    expect(angleFor(true, profile({ sitemap_lastmod: v(2019, "guess") }), now)).toBeNull();
  });
});

describe("defaultBody con ángulo", () => {
  it("suma la línea después del saludo en todas las versiones y sigue pasando la validación", () => {
    const line = "Vi que su sitio abre sin HTTPS: hoy los navegadores lo marcan como no seguro.";
    for (const variant of VARIANTS) {
      const body = defaultBody({ business_name: "Café Sol" }, "whatsapp", "Tomi", variant, line);
      const lines = body.split("\n");
      expect(lines[1]).toBe(line);
      expect(lines.at(-1)).toContain("no les escribo más");
      expect(bodyProblem(body)).toBeNull();
    }
  });

  it("sin ángulo el mensaje queda igual que antes", () => {
    expect(defaultBody({ business_name: "Nube" }, "email", "Tomi", "pregunta", null)).toBe(
      defaultBody({ business_name: "Nube" }, "email", "Tomi", "pregunta"),
    );
  });
});
