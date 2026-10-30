import { templateForCategory } from "@/lib/demos/templates";

/** Señales verificadas de la web actual del lead; solo valores `verified` llegan al score. */
export type WebSignals = {
  https: boolean | null;
  responsive: boolean | null;
  /** Píxel de Google o Meta verificado en la web (invierten en adquisición). */
  advertising?: boolean | null;
  /** El sitemap no se actualiza hace 3+ años. */
  stale_site?: boolean | null;
  /** La web declara schema (JSON-LD o microdata). */
  schema_markup?: boolean | null;
};

export type ScoreInput = {
  category: string | null;
  city: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  has_website: boolean | null;
  web?: WebSignals | null;
};

export type ScorePart = { label: string; points: number; earned: boolean };

/** Extrae las señales verificadas de `lead_research.data` (jsonb no confiable). */
export function webSignalsFrom(data: unknown): WebSignals | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  const verifiedBoolean = (obj: unknown, key: string): boolean | null => {
    if (!obj || typeof obj !== "object") return null;
    const s = (obj as Record<string, unknown>)[key];
    if (!s || typeof s !== "object") return null;
    const { value, confidence } = s as { value?: unknown; confidence?: unknown };
    return confidence === "verified" && typeof value === "boolean" ? value : null;
  };
  const signals = d.signals ?? null;
  // Publicidad: basta uno verificado por sí; si los dos están verificados y ninguno dice sí, es no.
  const g = verifiedBoolean(signals, "google_ads");
  const m = verifiedBoolean(signals, "meta_pixel");
  const advertising = g === true || m === true ? true : g === false && m === false ? false : null;
  // Abandono: el último `lastmod` del sitemap, 3+ años atrás. Un sitemap ausente no puntúa.
  let stale_site: boolean | null = null;
  if (d.sitemap_lastmod && typeof d.sitemap_lastmod === "object") {
    const { value, confidence } = d.sitemap_lastmod as { value?: unknown; confidence?: unknown };
    if (confidence === "verified" && typeof value === "number") {
      stale_site = value <= new Date().getFullYear() - 3;
    }
  }
  return {
    https: verifiedBoolean(d, "https"),
    responsive: verifiedBoolean(d, "responsive"),
    advertising,
    stale_site,
    schema_markup: verifiedBoolean(signals, "schema_markup"),
  };
}

/**
 * Qué tan fácil es venderle y mandarle una demo. Usa datos cargados del lead:
 * sin web propia (lo que vendemos), contacto directo y rubro con plantilla.
 * Si tiene web, suma por problemas verificados (sin HTTPS, no responsive, web
 * abandonada, sin schema) y por publicidad activa (señal de presupuesto).
 */
export function scoreParts(l: ScoreInput): ScorePart[] {
  const parts: ScorePart[] = [
    { label: "No tiene web", points: 35, earned: l.has_website === false },
    { label: "Tiene teléfono", points: 20, earned: !!l.phone },
    { label: "Rubro con plantilla", points: 20, earned: !!templateForCategory(l.category) },
    { label: "Tiene email", points: 10, earned: !!l.email },
    { label: "Tiene dirección", points: 10, earned: !!l.address },
    { label: "Tiene ciudad", points: 5, earned: !!l.city },
  ];
  if (l.has_website === true && l.web) {
    parts.push(
      { label: "Web sin HTTPS", points: 15, earned: l.web.https === false },
      { label: "Web no adaptada a celular", points: 15, earned: l.web.responsive === false },
    );
    if (l.web.advertising != null) {
      parts.push({ label: "Publicidad activa (Google/Meta)", points: 10, earned: l.web.advertising });
    }
    if (l.web.stale_site != null) {
      parts.push({ label: "Web sin actualizar (3+ años)", points: 10, earned: l.web.stale_site });
    }
    if (l.web.schema_markup != null) {
      parts.push({ label: "Sin schema SEO", points: 5, earned: !l.web.schema_markup });
    }
  }
  return parts;
}

export function computeScore(l: ScoreInput): number {
  return Math.min(100, scoreParts(l).reduce((n, p) => n + (p.earned ? p.points : 0), 0));
}
