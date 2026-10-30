import { describe, expect, it } from "vitest";
import { computeScore, webSignalsFrom } from "@/lib/leads/score";

const base = { category: null, city: null, address: null, phone: null, email: null, has_website: null };

describe("computeScore", () => {
  it("suma solo lo que el lead tiene", () => {
    expect(computeScore(base)).toBe(0);
    expect(computeScore({ ...base, phone: "11 5555 5555", has_website: false })).toBe(55);
  });
  it("un lead completo sin web y con plantilla llega a 100", () => {
    expect(
      computeScore({ category: "Barbería", city: "Rosario", address: "Calle 1", phone: "1", email: "a@b.co", has_website: false }),
    ).toBe(100);
  });
  it("con web propia no suma el punto principal", () => {
    expect(computeScore({ ...base, has_website: true, phone: "1" })).toBe(20);
  });
});

describe("score con perfil de web", () => {
  const withSite = { ...base, has_website: true, phone: "1" };
  it("suma por problemas verificados", () => {
    expect(computeScore({ ...withSite, web: { https: false, responsive: false } })).toBe(50);
    expect(computeScore({ ...withSite, web: { https: true, responsive: null } })).toBe(20);
  });
  it("sin web propia ignora el perfil", () => {
    expect(computeScore({ ...base, has_website: false, web: { https: false, responsive: false } })).toBe(35);
  });
  it("lead completo con web mala llega a 95", () => {
    const full = { category: "Barbería", city: "R", address: "C", phone: "1", email: "a@b.co", has_website: true };
    expect(computeScore({ ...full, web: { https: false, responsive: false } })).toBe(95);
  });
  it("webSignalsFrom solo toma señales verified", () => {
    expect(
      webSignalsFrom({
        https: { value: false, confidence: "verified" },
        responsive: { value: false, confidence: "guess" },
      }),
    ).toEqual({ https: false, responsive: null, advertising: null, stale_site: null, schema_markup: null });
    expect(webSignalsFrom("x")).toBeNull();
  });
  it("webSignalsFrom arma las señales nuevas", () => {
    const year = new Date().getFullYear();
    const r = webSignalsFrom({
      https: { value: true, confidence: "verified" },
      responsive: { value: true, confidence: "verified" },
      signals: {
        google_ads: { value: true, confidence: "verified" },
        meta_pixel: { value: false, confidence: "verified" },
        schema_markup: { value: false, confidence: "verified" },
      },
      sitemap_lastmod: { value: year - 5, confidence: "verified" },
    });
    expect(r).toEqual({ https: true, responsive: true, advertising: true, stale_site: true, schema_markup: false });
  });
  it("sin señal verificada de publicidad no se asume nada", () => {
    const r = webSignalsFrom({ signals: { google_ads: { value: true, confidence: "guess" } } });
    expect(r?.advertising).toBeNull();
    expect(r?.stale_site).toBeNull();
  });
});

describe("score con señales nuevas", () => {
  const withSite = { ...base, has_website: true, phone: "1" };
  it("publicidad activa suma 10", () => {
    expect(computeScore({ ...withSite, web: { https: true, responsive: true, advertising: true } })).toBe(30);
    expect(computeScore({ ...withSite, web: { https: true, responsive: true, advertising: false } })).toBe(20);
  });
  it("web abandonada suma 10 y sin schema suma 5", () => {
    expect(computeScore({ ...withSite, web: { https: true, responsive: true, stale_site: true, schema_markup: false } })).toBe(35);
    expect(computeScore({ ...withSite, web: { https: true, responsive: true, stale_site: false, schema_markup: true } })).toBe(20);
  });
  it("las señales nuevas solo puntúan con web propia", () => {
    expect(
      computeScore({ ...base, has_website: false, web: { https: null, responsive: null, advertising: true, stale_site: true, schema_markup: false } }),
    ).toBe(35);
  });
  it("con todas las señales el score sigue topeado en 100", () => {
    const full = { category: "Barbería", city: "R", address: "C", phone: "1", email: "a@b.co", has_website: true };
    expect(
      computeScore({
        ...full,
        web: { https: false, responsive: false, advertising: true, stale_site: true, schema_markup: false },
      }),
    ).toBe(100);
  });
});
