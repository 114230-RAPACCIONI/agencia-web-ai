// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  analyzeHtml,
  analyzeRobots,
  analyzeSitemap,
  extractSignals,
  isBlockedIp,
  profileWebsite,
  safeUrl,
} from "@/lib/leads/profile";

describe("isBlockedIp", () => {
  it.each([
    "127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254",
    "0.0.0.0", "100.64.0.1", "224.0.0.1", "::1", "::", "fc00::1", "fd12::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:10.0.0.1",
  ])("bloquea %s", (ip) => expect(isBlockedIp(ip)).toBe(true));

  it.each(["8.8.8.8", "172.32.0.1", "2606:4700:4700::1111"])("permite %s", (ip) =>
    expect(isBlockedIp(ip)).toBe(false),
  );

  it("bloquea lo que no es IP", () => expect(isBlockedIp("nope")).toBe(true));
});

describe("safeUrl", () => {
  it.each([
    "file:///etc/passwd", "ftp://example.com", "javascript:alert(1)", "http://localhost/",
    "http://127.0.0.1/", "http://[::1]/", "http://169.254.169.254/latest", "http://user:pw@example.com/",
    "http://example.com:8080/", "http://foo.local/", "http://db.internal/", "not a url",
  ])("rechaza %s", (u) => expect(safeUrl(u)).toBeNull());

  it("acepta http(s) públicas", () => {
    expect(safeUrl("https://example.com/x")?.hostname).toBe("example.com");
    expect(safeUrl("http://example.com:80/")).not.toBeNull();
  });

  it("resuelve redirects relativos y revalida", () => {
    expect(safeUrl("/otra", "https://example.com/a")?.toString()).toBe("https://example.com/otra");
    expect(safeUrl("http://10.0.0.1/", "https://example.com/a")).toBeNull();
  });
});

describe("analyzeHtml", () => {
  const now = new Date("2026-10-26T00:00:00Z");
  const body = "x".repeat(300);

  it("detecta viewport", () => {
    const r = analyzeHtml(`<meta name="viewport" content="width=device-width">${body}`, null, now);
    expect(r.responsive).toEqual({ value: true, confidence: "verified" });
  });

  it("sin viewport es solo 'guess'", () => {
    expect(analyzeHtml(`<html>${body}</html>`, null, now).responsive).toEqual({ value: false, confidence: "guess" });
  });

  it("sin viewport en un documento completo es 'verified'", () => {
    expect(analyzeHtml(`<html>${"x".repeat(1200)}</html>`, null, now).responsive).toEqual({ value: false, confidence: "verified" });
  });

  it("HTML casi vacío no se juzga", () => {
    expect(analyzeHtml("<html></html>", null, now).responsive.confidence).toBe("invalid");
  });

  it("año por copyright, ignora años futuros", () => {
    expect(analyzeHtml("© 2014 Mi Negocio", null, now).stale_year.value).toBe(2014);
    expect(analyzeHtml("Copyright 2099", null, now).stale_year.value).toBeNull();
  });

  it("Last-Modified tiene prioridad", () => {
    expect(analyzeHtml("© 2014", "Tue, 01 Mar 2016 10:00:00 GMT", now).stale_year.value).toBe(2016);
  });
});

describe("extractSignals", () => {
  const body = "x".repeat(300);

  it("HTML corto no se juzga", () => {
    expect(extractSignals("<html></html>").schema_markup.confidence).toBe("invalid");
  });

  it("detecta schema JSON-LD y microdata", () => {
    expect(extractSignals(`<html>${body}<script type="application/ld+json">{}</script>`).schema_markup.value).toBe(true);
    expect(extractSignals(`<div itemscope itemtype="https://schema.org/LocalBusiness">${body}</div>`).schema_markup.value).toBe(true);
    expect(extractSignals(`<html>${body}</html>`).schema_markup.value).toBe(false);
  });

  it("detecta píxeles de Google y de Meta por separado", () => {
    const s = extractSignals(`<html>${body}<script src="https://connect.facebook.net/en_US/fbevents.js"></script></html>`);
    expect(s.meta_pixel.value).toBe(true);
    expect(s.google_ads.value).toBe(false);
    const g = extractSignals(`<html>${body}<script src="https://www.googletagmanager.com/gtag/js"></script></html>`);
    expect(g.google_ads.value).toBe(true);
    expect(g.meta_pixel.value).toBe(false);
  });

  it("la agencia del footer se registra con su enlace, solo con etiqueta de atribución", () => {
    const html = `<html>${body}<footer><a href="https://estudio-x.com.ar">Sitio web por Estudio X</a></footer></html>`;
    const s = extractSignals(html, "https://negocio.com/");
    expect(s.incumbent_agency.value).toEqual({ name: "Sitio web por Estudio X", url: "https://estudio-x.com.ar/" });
    expect(s.incumbent_agency.confidence).toBe("verified");
  });

  it("un enlace del footer sin etiqueta de atribución no registra agencia", () => {
    const html = `<html>${body}<a href="https://estudio-x.com.ar">Estudio X</a></html>`;
    expect(extractSignals(html).incumbent_agency.value).toBeNull();
  });

  it("rechaza href de javascript y rutas relativas sin base", () => {
    const js = `<html>${body}<a href="javascript:void(0)">Powered by Alguien</a></html>`;
    expect(extractSignals(js).incumbent_agency.value).toBeNull();
    const rel = `<html>${body}<a href="/estudio">Hecho por Estudio</a></html>`;
    expect(extractSignals(rel).incumbent_agency.value).toBeNull();
    expect(extractSignals(rel, "https://negocio.com/").incumbent_agency.value?.url).toBe("https://negocio.com/estudio");
  });

  it("el mailto es verified, el texto plano es guess y example.com se ignora", () => {
    expect(extractSignals(`<html>${body}<a href="mailto:hola@negocio.com.ar">Escribinos</a></html>`).contact_email).toEqual({
      value: "hola@negocio.com.ar",
      confidence: "verified",
    });
    expect(extractSignals(`<html>${body} contacto: ventas@negocio.com.ar</html>`).contact_email.confidence).toBe("guess");
    expect(extractSignals(`<html>${body} user@example.com</html>`).contact_email.value).toBeNull();
  });
});

describe("analyzeRobots", () => {
  it("archivo ausente o vacío no se juzga", () => {
    expect(analyzeRobots(null)).toEqual({ value: null, confidence: "invalid" });
    expect(analyzeRobots("  ")).toEqual({ value: null, confidence: "invalid" });
  });

  it("bloquea GPTBot con Disallow: /", () => {
    const txt = "User-agent: *\nDisallow:\n\nUser-agent: GPTBot\nDisallow: /";
    expect(analyzeRobots(txt)).toEqual({ value: true, confidence: "verified" });
  });

  it("permite explícitamente a un bot de IA", () => {
    const txt = "User-agent: GPTBot\nAllow: /\n\nUser-agent: *\nDisallow:";
    expect(analyzeRobots(txt).value).toBe(false);
  });

  it("un Disallow parcial de otro grupo no cuenta como bloqueo", () => {
    const txt = "User-agent: *\nDisallow: /wp-admin/\n\nUser-agent: CCBot\nDisallow: /privado/";
    expect(analyzeRobots(txt).value).toBe(false);
  });

  it("ignora comentarios", () => {
    expect(analyzeRobots("# User-agent: GPTBot\n# Disallow: /").value).toBe(false);
  });
});

describe("analyzeSitemap", () => {
  const now = new Date("2026-10-26T00:00:00Z");

  it("sin XML no se juzga", () => {
    expect(analyzeSitemap(null, now).confidence).toBe("invalid");
    expect(analyzeSitemap("<html>404</html>", now).confidence).toBe("invalid");
  });

  it("toma el lastmod más reciente, sin años futuros", () => {
    const xml = "<urlset><url><lastmod>2019-01-01</lastmod></url><url><lastmod>2025-06-12</lastmod></url></urlset>";
    expect(analyzeSitemap(xml, now)).toEqual({ value: 2025, confidence: "verified" });
    expect(analyzeSitemap("<lastmod>2099-01-01</lastmod>", now).value).toBeNull();
  });
});

describe("profileWebsite", () => {
  it("no hace red con URLs bloqueadas", async () => {
    const p = await profileWebsite("http://169.254.169.254/latest/meta-data");
    expect(p.error).toBe("invalid_url");
    expect(p.https.confidence).toBe("invalid");
  });

  it("bloquea hosts que resuelven a IP privada", async () => {
    const p = await profileWebsite("http://127.0.0.1.nip.io/");
    expect(p.error).not.toBeNull();
    expect(p.final_url).toBeNull();
  });
});
