/** Perfil web → filas de observaciones: doble escritura junto a `lead_research.data`
 * hasta que las lecturas (score, UI) se muden a esta tabla. Solo valores no nulos:
 * lo `invalid` no es un dato y no se almacena. */
import type { Signal, WebProfile } from "./profile";

export type ObservationRow = {
  lead_id: string;
  signal_code: string;
  value_bool?: boolean;
  value_num?: number;
  value_text?: string;
  confidence: "verified" | "guess";
  evidence_url?: string;
};

function confidenceOf(s: { confidence: string }): "verified" | "guess" | null {
  if (s.confidence === "verified") return "verified";
  if (s.confidence === "guess") return "guess";
  return null;
}

export function observationsFromProfile(leadId: string, p: WebProfile): ObservationRow[] {
  if (p.error) return [];
  const rows: ObservationRow[] = [];

  const bool = (signal_code: string, s: Signal<boolean>) => {
    const confidence = confidenceOf(s);
    if (s.value === null || confidence === null) return;
    rows.push({ lead_id: leadId, signal_code, value_bool: s.value, confidence });
  };
  const num = (signal_code: string, s: Signal<number>) => {
    const confidence = confidenceOf(s);
    if (s.value === null || confidence === null) return;
    rows.push({ lead_id: leadId, signal_code, value_num: s.value, confidence });
  };
  const text = (signal_code: string, s: Signal<string>, evidence_url?: string) => {
    const confidence = confidenceOf(s);
    if (!s.value || confidence === null) return;
    rows.push({ lead_id: leadId, signal_code, value_text: s.value, confidence, ...(evidence_url ? { evidence_url } : {}) });
  };

  bool("https", p.https);
  bool("responsive", p.responsive);
  num("response_ms", p.response_ms);
  num("stale_year", p.stale_year);
  num("sitemap_lastmod", p.sitemap_lastmod);
  bool("ai_crawlers_blocked", p.ai_crawlers_blocked);
  bool("schema_markup", p.signals.schema_markup);
  bool("google_ads", p.signals.google_ads);
  bool("meta_pixel", p.signals.meta_pixel);
  text("incumbent_agency", {
    value: p.signals.incumbent_agency.value?.name ?? null,
    confidence: p.signals.incumbent_agency.confidence,
  }, p.signals.incumbent_agency.value?.url);
  text("contact_email", p.signals.contact_email);

  return rows;
}
