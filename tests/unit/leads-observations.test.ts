// @vitest-environment node
import { describe, expect, it } from "vitest";
import { observationsFromProfile } from "@/lib/leads/observations";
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
