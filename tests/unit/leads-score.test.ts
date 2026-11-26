import { describe, expect, it } from "vitest";
import { OLD_SITE_THRESHOLD, computeScore, scoreParts, webPresenceOf, webSignalsFrom } from "@/lib/leads/score";

const base = { category: null, city: null, address: null, phone: null, email: null, has_website: null };

describe("computeScore", () => {
  it("suma solo lo que el lead tiene", () => {
    expect(computeScore(base)).toBe(0);
    expect(computeScore({ ...base, phone: "11 5555 5555", has_website: false })).toBe(75);
  });
  it("un lead completo sin web llega a 100", () => {
    expect(
      computeScore({ category: "Barbería", city: "Rosario", address: "Calle 1", phone: "1", email: "a@b.co", has_website: false }),
    ).toBe(100);
  });
  it("con web propia no suma el punto principal", () => {
    expect(computeScore({ ...base, has_website: true, phone: "1" })).toBe(30);
  });
});

describe("score con perfil de web", () => {
  const withSite = { ...base, has_website: true, phone: "1" };
  it("suma por problemas verificados", () => {
    expect(computeScore({ ...withSite, web: { https: false, responsive: false } })).toBe(60);
    expect(computeScore({ ...withSite, web: { https: true, responsive: null } })).toBe(30);
  });
  it("sin web propia ignora el perfil", () => {
    expect(computeScore({ ...base, has_website: false, web: { https: false, responsive: false } })).toBe(45);
  });
  it("lead completo con web mala llega a 85", () => {
    const full = { category: "Barbería", city: "R", address: "C", phone: "1", email: "a@b.co", has_website: true };
    expect(computeScore({ ...full, web: { https: false, responsive: false } })).toBe(85);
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
    expect(computeScore({ ...withSite, web: { https: true, responsive: true, advertising: true } })).toBe(40);
    expect(computeScore({ ...withSite, web: { https: true, responsive: true, advertising: false } })).toBe(30);
  });
  it("web abandonada suma 10 y sin schema suma 5", () => {
    expect(computeScore({ ...withSite, web: { https: true, responsive: true, stale_site: true, schema_markup: false } })).toBe(45);
    expect(computeScore({ ...withSite, web: { https: true, responsive: true, stale_site: false, schema_markup: true } })).toBe(30);
  });
  it("las señales nuevas solo puntúan con web propia", () => {
    expect(
      computeScore({ ...base, has_website: false, web: { https: null, responsive: null, advertising: true, stale_site: true, schema_markup: false } }),
    ).toBe(45);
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

describe("Etapa B: solo redes y web vieja", () => {
  it("solo redes o link-in-bio cuenta como «No tiene web», aunque has_website diga lo contrario", () => {
    expect(computeScore({ ...base, phone: "1", has_website: true, website_url: "https://instagram.com/cafe" })).toBe(75);
    expect(computeScore({ ...base, phone: "1", has_website: false, website_url: "https://linktr.ee/cafe" })).toBe(75);
    expect(computeScore({ ...base, phone: "1", has_website: true, website_url: "https://cafe.com.ar" })).toBe(30);
    // Con red social no se suman problemas de «web propia».
    expect(computeScore({ ...base, phone: "1", website_url: "https://facebook.com/cafe", web: { https: false, responsive: false } })).toBe(75);
  });

  it("webPresenceOf: la URL manda; sin URL, el booleano", () => {
    expect(webPresenceOf({ has_website: true, website_url: "https://wa.me/549" })).toBe("social_only");
    expect(webPresenceOf({ has_website: false, website_url: null })).toBe("none");
    expect(webPresenceOf({ has_website: true })).toBe("own");
    expect(webPresenceOf({ has_website: null })).toBeNull();
  });

  const own = { ...base, phone: "1", has_website: true, website_url: "https://viejo.com.ar" };
  it("web propia claramente vieja suma 25, sin llegar a un lead sin web", () => {
    expect(computeScore({ ...own, old_site_score: 70 })).toBe(55);
    expect(computeScore({ ...own, old_site_score: OLD_SITE_THRESHOLD })).toBe(55);
    expect(computeScore({ ...own, old_site_score: OLD_SITE_THRESHOLD - 1 })).toBe(30);
    expect(computeScore({ ...own, old_site_score: null })).toBe(30);
    expect(computeScore({ ...own, old_site_score: 70 })).toBeLessThan(computeScore({ ...own, website_url: null, has_website: false }));
  });

  it("la bonificación completa hasta 40 puntos de web, nunca más", () => {
    // HTTPS + responsive ya suman 30: la bonificación solo agrega 10.
    expect(computeScore({ ...own, web: { https: false, responsive: false }, old_site_score: 90 })).toBe(70);
    // Con 40 o más por problemas verificados no suma nada.
    const parts = scoreParts({ ...own, web: { https: false, responsive: false, stale_site: true }, old_site_score: 90 });
    expect(parts.at(-1)).toMatchObject({ label: "Web propia vieja (revisión 90/100)", earned: false });
    expect(computeScore({ ...own, web: { https: false, responsive: false, stale_site: true }, old_site_score: 90 })).toBe(70);
    expect(computeScore({ ...own, web: { https: false, responsive: false }, old_site_score: 90 })).toBeLessThan(75);
  });

  it("la revisión no aplica sin web propia", () => {
    expect(computeScore({ ...base, phone: "1", has_website: false, old_site_score: 100 })).toBe(75);
    expect(scoreParts({ ...base, has_website: false, old_site_score: 100 }).some((p) => p.label.startsWith("Web propia vieja"))).toBe(false);
  });
});
