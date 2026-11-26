/** Búsqueda de prospectos en OpenStreetMap (Overpass). La respuesta es dato no confiable: todo se re-valida con toLeadInput. */
import { toLeadInput, type LeadInput } from "./input";

type OsmCategory = {
  id: string;
  label: string;
  /** Rubro que se guarda en el lead: va al resumen de diseño de la demo a medida. */
  category: string;
  /** Filtros Overpass; el negocio entra si cumple cualquiera. */
  filters: readonly string[];
};

export const OSM_CATEGORIES: readonly OsmCategory[] = [
  // Rubros con plantilla propia (ver docs/DEMO_REGISTRY.md).
  { id: "peluqueria", label: "Peluquería", category: "peluquería", filters: ['["shop"="hairdresser"]["hairdresser"!="barber"]["name"!~"barber",i]'] },
  { id: "barberia", label: "Barbería", category: "barbería", filters: ['["shop"="hairdresser"]["hairdresser"="barber"]', '["shop"="hairdresser"]["name"~"barber",i]'] },
  { id: "taller", label: "Taller mecánico", category: "taller mecánico", filters: ['["shop"="car_repair"]'] },
  { id: "cafeteria", label: "Cafetería", category: "cafetería", filters: ['["amenity"="cafe"]'] },
  { id: "hotel", label: "Hotel", category: "hotel", filters: ['["tourism"~"^(hotel|motel)$"]'] },
  { id: "alojamiento", label: "Cabañas y alojamiento", category: "alojamiento", filters: ['["tourism"~"^(guest_house|chalet|apartment|hostel)$"]'] },
  { id: "clinica", label: "Clínica o consultorio", category: "clínica", filters: ['["amenity"~"^(clinic|doctors)$"]', '["healthcare"="clinic"]'] },
  { id: "inmobiliaria", label: "Inmobiliaria", category: "inmobiliaria", filters: ['["office"="estate_agent"]'] },
  { id: "constructora", label: "Constructora y arquitectura", category: "constructora", filters: ['["office"~"^(construction_company|architect)$"]'] },
  { id: "industrial", label: "Industria y mayorista", category: "mayorista", filters: ['["shop"~"^(wholesale|trade)$"]', '["craft"="sawmill"]'] },
  { id: "b2b", label: "Agencias y consultoras", category: "servicios b2b", filters: ['["office"~"^(advertising_agency|consulting)$"]'] },
  { id: "electrica", label: "Electricidad e iluminación", category: "electricidad", filters: ['["craft"="electrician"]', '["shop"="lighting"]'] },
  { id: "marca", label: "Regalería y decoración", category: "regalería y decoración", filters: ['["shop"~"^(gift|interior_decoration)$"]'] },
  { id: "pilates", label: "Pilates y yoga", category: "pilates", filters: ['["leisure"~"^(fitness_centre|sports_centre)$"]["sport"~"pilates|yoga",i]', '["leisure"="fitness_centre"]["name"~"pilates|yoga",i]'] },
  // Sin plantilla: la demo sale del motor generativo (lane `generated`).
  { id: "restaurante", label: "Restaurante", category: "restaurante", filters: ['["amenity"="restaurant"]'] },
  { id: "heladeria", label: "Heladería", category: "heladería", filters: ['["amenity"="ice_cream"]', '["shop"="ice_cream"]'] },
  { id: "panaderia", label: "Panadería", category: "panadería", filters: ['["shop"~"^(bakery|pastry)$"]'] },
  { id: "estetica", label: "Estética y uñas", category: "centro de estética", filters: ['["shop"="beauty"]'] },
  { id: "odontologia", label: "Odontología", category: "odontología", filters: ['["amenity"="dentist"]', '["healthcare"="dentist"]'] },
  { id: "veterinaria", label: "Veterinaria", category: "veterinaria", filters: ['["amenity"="veterinary"]'] },
  { id: "optica", label: "Óptica", category: "óptica", filters: ['["shop"="optician"]'] },
];

/** Provincias por código ISO 3166-2: en OSM el código es más estable que el nombre (Córdoba es ciudad y provincia). */
export const PROVINCES = [
  { code: "AR-C", name: "Ciudad Autónoma de Buenos Aires" },
  { code: "AR-B", name: "Buenos Aires" },
  { code: "AR-K", name: "Catamarca" },
  { code: "AR-H", name: "Chaco" },
  { code: "AR-U", name: "Chubut" },
  { code: "AR-X", name: "Córdoba" },
  { code: "AR-W", name: "Corrientes" },
  { code: "AR-E", name: "Entre Ríos" },
  { code: "AR-P", name: "Formosa" },
  { code: "AR-Y", name: "Jujuy" },
  { code: "AR-L", name: "La Pampa" },
  { code: "AR-F", name: "La Rioja" },
  { code: "AR-M", name: "Mendoza" },
  { code: "AR-N", name: "Misiones" },
  { code: "AR-Q", name: "Neuquén" },
  { code: "AR-R", name: "Río Negro" },
  { code: "AR-A", name: "Salta" },
  { code: "AR-J", name: "San Juan" },
  { code: "AR-D", name: "San Luis" },
  { code: "AR-Z", name: "Santa Cruz" },
  { code: "AR-S", name: "Santa Fe" },
  { code: "AR-G", name: "Santiago del Estero" },
  { code: "AR-V", name: "Tierra del Fuego" },
  { code: "AR-T", name: "Tucumán" },
] as const;

export const MAX_RESULTS = 100;

export function osmCategory(id: string) {
  return OSM_CATEGORIES.find((c) => c.id === id) ?? null;
}

export function province(code: string | null | undefined) {
  return code ? (PROVINCES.find((p) => p.code === code) ?? null) : null;
}

/** Solo letras, espacios, guiones y puntos: va dentro de una consulta Overpass. */
export function cleanCity(raw: string): string | null {
  const s = raw.normalize("NFC").replace(/[^\p{L}\s.'-]/gu, " ").replace(/\s+/g, " ").trim();
  return s.length >= 2 && s.length <= 60 ? s : null;
}

/** Sin provincia busca la ciudad en todo el país; con provincia, solo dentro de ella. Un código desconocido invalida la consulta. */
export function buildQuery(categoryId: string, city: string, provinceCode?: string | null): string | null {
  const cat = osmCategory(categoryId);
  const c = cleanCity(city);
  const prov = province(provinceCode);
  if (!cat || !c || (provinceCode && !prov)) return null;
  const name = c.replace(/["'\\]/g, "");
  const scope = prov ? `area["ISO3166-2"="${prov.code}"]->.p;\n` : "";
  const searches = cat.filters.map((f) => `  nwr${f}["name"](area.a);`).join("\n");
  return `[out:json][timeout:25];
area["ISO3166-1"="AR"]->.ar;
${scope}area["name"="${name}"]["boundary"="administrative"](${prov ? "area.p" : "area.ar"})->.a;
(
${searches}
);
out center tags ${MAX_RESULTS};`;
}

type OsmElement = { type?: string; id?: number; lat?: unknown; lon?: unknown; center?: { lat?: unknown; lon?: unknown }; tags?: Record<string, unknown> };

/** lat/lon: el nodo o el centro de la vía; sirven para deduplicar contra otras fuentes por cercanía. */
export type Candidate = LeadInput & { osm_id: string; lat?: number | null; lon?: number | null };

function coords(el: OsmElement): { lat: number | null; lon: number | null } {
  const lat = el.lat ?? el.center?.lat;
  const lon = el.lon ?? el.center?.lon;
  const ok = typeof lat === "number" && typeof lon === "number" && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
  return ok ? { lat, lon } : { lat: null, lon: null };
}

function tag(t: Record<string, unknown>, ...keys: string[]): string | null {
  for (const k of keys) {
    const v = t[k];
    if (typeof v === "string" && v.trim()) return v.split(";")[0].trim();
  }
  return null;
}

/** Convierte elementos OSM en prospectos válidos. Los contactos inválidos se descartan sin perder el negocio. */
export function parseElements(elements: unknown, categoryId: string, city: string, provinceCode?: string | null): Candidate[] {
  const cat = osmCategory(categoryId);
  if (!cat || !Array.isArray(elements)) return [];
  const region = province(provinceCode)?.name ?? null;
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
      region: tag(t, "addr:province", "addr:state") ?? region,
      address: street ? (num ? `${street} ${num}` : street) : null,
      phone: tag(t, "phone", "contact:phone", "contact:mobile", "mobile", "contact:whatsapp"),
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
    out.push({ ...r.lead, osm_id: `${el.type}/${el.id}`, ...coords(el) });
  }
  return out;
}

// Los servidores públicos de Overpass se saturan seguido: se prueba el siguiente si uno falla.
const ENDPOINTS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];

export async function searchOsm(
  categoryId: string,
  city: string,
  provinceCode?: string | null,
): Promise<Candidate[] | { error: string }> {
  const query = buildQuery(categoryId, city, provinceCode);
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
      return parseElements(json.elements, categoryId, cleanCity(city) ?? city, provinceCode);
    } catch {
      continue;
    }
  }
  return { error: "OpenStreetMap está saturado o no responde. Probá de nuevo en unos minutos." };
}
