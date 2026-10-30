/** Búsqueda de prospectos en OpenStreetMap (Overpass). La respuesta es dato no confiable: todo se re-valida con toLeadInput. */
import { toLeadInput, type LeadInput } from "./input";

export const OSM_CATEGORIES = [
  { id: "peluqueria", label: "Peluquería", category: "peluquería", filter: '["shop"="hairdresser"]' },
  { id: "barberia", label: "Barbería", category: "barbería", filter: '["shop"="hairdresser"]["name"~"barber",i]' },
  { id: "taller", label: "Taller mecánico", category: "taller mecánico", filter: '["shop"="car_repair"]' },
] as const;

export const MAX_RESULTS = 100;

export function osmCategory(id: string) {
  return OSM_CATEGORIES.find((c) => c.id === id) ?? null;
}

/** Solo letras, espacios, guiones y puntos: va dentro de una consulta Overpass. */
export function cleanCity(raw: string): string | null {
  const s = raw.normalize("NFC").replace(/[^\p{L}\s.'-]/gu, " ").replace(/\s+/g, " ").trim();
  return s.length >= 2 && s.length <= 60 ? s : null;
}

export function buildQuery(categoryId: string, city: string): string | null {
  const cat = osmCategory(categoryId);
  const c = cleanCity(city);
  if (!cat || !c) return null;
  const name = c.replace(/["'\\]/g, "");
  return `[out:json][timeout:25];
area["ISO3166-1"="AR"]->.ar;
area["name"="${name}"]["boundary"="administrative"](area.ar)->.a;
nwr${cat.filter}["name"](area.a);
out center tags ${MAX_RESULTS};`;
}

type OsmElement = { type?: string; id?: number; tags?: Record<string, unknown> };

export type Candidate = LeadInput & { osm_id: string };

function tag(t: Record<string, unknown>, ...keys: string[]): string | null {
  for (const k of keys) {
    const v = t[k];
    if (typeof v === "string" && v.trim()) return v.split(";")[0].trim();
  }
  return null;
}

/** Convierte elementos OSM en prospectos válidos. Los contactos inválidos se descartan sin perder el negocio. */
export function parseElements(elements: unknown, categoryId: string, city: string): Candidate[] {
  const cat = osmCategory(categoryId);
  if (!cat || !Array.isArray(elements)) return [];
  const out: Candidate[] = [];
  const seen = new Set<string>();
  for (const el of elements as OsmElement[]) {
    const t = el?.tags;
    if (!t || typeof t !== "object" || !el.type || typeof el.id !== "number") continue;
    const street = tag(t, "addr:street");
    const num = tag(t, "addr:housenumber");
    const raw = {
      business_name: tag(t, "name"),
      category: cat.category,
      city: tag(t, "addr:city") ?? city,
      address: street ? (num ? `${street} ${num}` : street) : null,
      phone: tag(t, "phone", "contact:phone", "contact:mobile", "mobile"),
      email: tag(t, "email", "contact:email"),
      website_url: tag(t, "website", "contact:website", "url"),
    };
    const key = `${raw.business_name}|${raw.address ?? ""}`.toLowerCase();
    if (seen.has(key)) continue;
    const r = [raw, { ...raw, phone: null, email: null }, { ...raw, phone: null, email: null, website_url: null }]
      .map((x) => toLeadInput(x))
      .find((x) => "lead" in x);
    if (!r || !("lead" in r)) continue;
    seen.add(key);
    out.push({ ...r.lead, osm_id: `${el.type}/${el.id}` });
  }
  return out;
}

// Los servidores públicos de Overpass se saturan seguido: se prueba el siguiente si uno falla.
const ENDPOINTS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];

export async function searchOsm(categoryId: string, city: string): Promise<Candidate[] | { error: string }> {
  const query = buildQuery(categoryId, city);
  if (!query) return { error: "Elegí un rubro y escribí una ciudad válida." };
  for (const url of ENDPOINTS) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "agencia-web-ai/0.1 (uso interno)" },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(30_000),
        cache: "no-store",
      });
      if (!res.ok) continue;
      const json = (await res.json()) as { elements?: unknown };
      return parseElements(json.elements, categoryId, cleanCity(city) ?? city);
    } catch {
      continue;
    }
  }
  return { error: "OpenStreetMap está saturado o no responde. Probá de nuevo en unos minutos." };
}
