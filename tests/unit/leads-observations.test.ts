// @vitest-environment node
import { describe, expect, it } from "vitest";
import { latestOldSiteScores, observationsFromAudit, observationsFromProfile } from "@/lib/leads/observations";
import type { WebProfile } from "@/lib/leads/profile";

const LEAD = "c0000000-0000-0000-0000-000000000001";

function profile(over: Partial<WebProfile> = {}): WebProfile {
  return {
    url: "https://negocio.com/",
    final_url: "https://negocio.com/",
    https: { value: true, confidence: "verified" },
    responsive: { value: false, confidence: "verified" },
    response_ms: { value: 300, confidence: "verified" },
    stale_year: { value: 2019, confidence: "guess" },
    sitemap_lastmod: { value: 2019, confidence: "verified" },
    ai_crawlers_blocked: { value: false, confidence: "verified" },
    signals: {
      schema_markup: { value: false, confidence: "verified" },
      google_ads: { value: true, confidence: "verified" },
      meta_pixel: { value: false, confidence: "verified" },
      incumbent_agency: { value: { name: "Sitio web por Estudio X", url: "https://x.test/" }, confidence: "verified" },
      contact_email: { value: null, confidence: "invalid" },
    },
    error: null,
    ...over,
  };
}

describe("observationsFromProfile", () => {
  it("convierte cada señal no nula en su fila", () => {
    const rows = observationsFromProfile(LEAD, profile());
    expect(rows.map((r) => r.signal_code).sort()).toEqual(
      [
        "ai_crawlers_blocked", "google_ads", "https", "incumbent_agency",
        "meta_pixel", "response_ms", "responsive", "schema_markup", "sitemap_lastmod", "stale_year",
      ].sort(),
    );
    expect(rows.every((r) => r.lead_id === LEAD)).toBe(true);
    const agency = rows.find((r) => r.signal_code === "incumbent_agency");
    expect(agency).toMatchObject({
      value_text: "Sitio web por Estudio X",
      confidence: "verified",
      evidence_url: "https://x.test/",
    });
    const stale = rows.find((r) => r.signal_code === "stale_year");
    expect(stale).toMatchObject({ value_num: 2019, confidence: "guess" });
  });

  it("lo invalid o sin valor no genera fila", () => {
    const rows = observationsFromProfile(
      LEAD,
      profile({ signals: { ...profile().signals, contact_email: { value: null, confidence: "invalid" } } }),
    );
    expect(rows.find((r) => r.signal_code === "contact_email")).toBeUndefined();
    expect(rows.find((r) => r.signal_code === "response_ms")?.value_num).toBe(300);
  });

  it("un perfil con error no emite observaciones", () => {
    expect(observationsFromProfile(LEAD, profile({ error: "http_404" }))).toEqual([]);
  });
});

describe("observationsFromAudit", () => {
  it("guarda el puntaje y una fila por señal con evidencia", () => {
    const rows = observationsFromAudit(LEAD, {
      url: "http://viejo.com.ar/",
      final_url: "http://viejo.com.ar/",
      score: 45,
      signals: [
        { code: "no_https", points: 20, evidence: "Abre por http." },
        { code: "no_viewport", points: 25, evidence: "Sin viewport." },
      ],
      error: null,
    });
    expect(rows).toEqual([
      { lead_id: LEAD, signal_code: "old_site_score", value_num: 45, confidence: "verified", evidence_url: "http://viejo.com.ar/" },
      { lead_id: LEAD, signal_code: "old_site_signal", value_text: "no_https: Abre por http.", confidence: "verified", evidence_url: "http://viejo.com.ar/" },
      { lead_id: LEAD, signal_code: "old_site_signal", value_text: "no_viewport: Sin viewport.", confidence: "verified", evidence_url: "http://viejo.com.ar/" },
    ]);
  });

  it("una web sana deja solo el puntaje 0; una revisión con error no deja nada", () => {
    expect(observationsFromAudit(LEAD, { url: "https://a.com/", final_url: "https://a.com/", score: 0, signals: [], error: null })).toHaveLength(1);
    expect(observationsFromAudit(LEAD, { url: "x", final_url: null, score: 0, signals: [], error: "invalid_url" })).toEqual([]);
  });

  it("latestOldSiteScores toma la última verificada de cada lead", () => {
    const m = latestOldSiteScores([
      { lead_id: "a", signal_code: "old_site_score", value_num: 30, confidence: "verified", observed_at: "2026-11-01T00:00:00+00:00" },
      { lead_id: "a", signal_code: "old_site_score", value_num: 80, confidence: "verified", observed_at: "2026-11-20T00:00:00+00:00" },
      { lead_id: "b", signal_code: "old_site_score", value_num: 90, confidence: "guess", observed_at: "2026-11-20T00:00:00+00:00" },
      { lead_id: "c", signal_code: "https", value_num: 1, confidence: "verified", observed_at: "2026-11-20T00:00:00+00:00" },
    ]);
    expect([...m]).toEqual([["a", 80]]);
    expect(latestOldSiteScores(null).size).toBe(0);
  });
});
