/**
 * Overture Maps (places): mapeo de los rubros de OSM_CATEGORIES a la taxonomía de Overture y
 * conversión de un registro a lead. Lo usa scripts/import-overture.mjs; la app no consulta Overture.
 * Desde 2026 Overture reemplazó `categories` por `taxonomy` (primary + hierarchy) y `basic_category`.
 * El registro es dato no confiable: todo pasa por toLeadInput.
 */
import { toLeadInput, type LeadInput } from "./input";
import { OSM_CATEGORIES, osmCategory } from "./osm";
import { classifyWebsite, firstOwnWebsite, linkKind, type WebPresence } from "./website";

export const OVERTURE_RELEASE = "2026-11-18.0";
export const OVERTURE_PLACES = (release = OVERTURE_RELEASE) =>
  `s3://overturemaps-us-west-2/release/${release}/theme=places/type=place/*`;
export const OVERTURE_DIVISION_AREAS = (release = OVERTURE_RELEASE) =>
  `s3://overturemaps-us-west-2/release/${release}/theme=divisions/type=division_area/*`;

/**
 * `any`: el rubro entra si cualquiera de estos valores está en `taxonomy.hierarchy` (incluye subtipos:
 * «restaurant» abarca pizzerías y parrillas). `primary`: solo si `taxonomy.primary` es exactamente ese
 * valor (para categorías genéricas como «lodging», que como ancestro también abarcaría hoteles).
 * Valores tomados de la release 2026-11-18.0 (Córdoba y Calamuchita).
 */
export type OvertureRule = { any: readonly string[]; primary?: readonly string[] };

export const OVERTURE_RUBROS: Readonly<Record<string, OvertureRule>> = {
  peluqueria: { any: ["hair_salon"] },
  barberia: { any: ["barber"] },
  taller: { any: ["automotive_repair", "auto_body_shop"], primary: ["automotive_service"] },
  cafeteria: { any: ["cafe", "coffee_shop"] },
  hotel: { any: ["hotel", "resort"] },
  alojamiento: {
    any: ["cabin", "cottage", "lodge", "private_lodging", "bed_and_breakfast", "inn", "hostel", "guest_house"],
    primary: ["lodging"],
  },
  clinica: {
    any: ["primary_care_or_general_clinic", "doctors_office", "pediatric_clinic", "specialized_health_care", "reproductive_perinatal_and_womens_care"],
    primary: ["outpatient_care_facility", "vision_or_eye_care_clinic"],
  },
  inmobiliaria: { any: ["real_estate_agent", "property_management", "commercial_real_estate"], primary: ["real_estate_service"] },
  constructora: { any: ["building_or_construction_service", "home_developer", "architect", "architectural_designer"] },
  industrial: { any: ["wholesaler", "supplier_or_distributor", "manufacturer", "building_supply_store"] },
  b2b: {
    any: ["advertising_agency", "marketing_agency", "internet_marketing_service", "business_consulting", "b2b_advertising_and_marketing_service", "b2b_business_management_service"],
  },
  electrica: { any: ["electrician", "lighting_store"] },
  marca: { any: ["gift_shop", "home_decor_store"], primary: ["flowers_and_gifts_store"] },
  pilates: { any: ["pilates_studio", "yoga_studio"] },
  restaurante: { any: ["restaurant"] },
  heladeria: { any: ["ice_cream_shop"] },
  panaderia: { any: ["bakery"] },
  estetica: { any: ["beauty_salon", "nail_salon", "skin_care_and_makeup", "hair_removal"] },
  odontologia: { any: ["dental_clinic"] },
  veterinaria: { any: ["veterinarian"] },
  optica: { any: ["eyewear_store", "optometry"] },
};

const TAXON = /^[a-z0-9_]{2,60}$/;

export type Taxonomy = { primary?: string | null; hierarchy?: readonly string[] | null } | null | undefined;

/** Primer rubro (en el orden de OSM_CATEGORIES) cuyo criterio cumple la taxonomía, entre los pedidos. */
export function rubroForTaxonomy(t: Taxonomy, among: readonly string[] = Object.keys(OVERTURE_RUBROS)): string | null {
  if (!t) return null;
  const hierarchy = new Set([...(t.hierarchy ?? []), ...(t.primary ? [t.primary] : [])]);
  for (const c of OSM_CATEGORIES) {
    if (!among.includes(c.id)) continue;
    const rule = OVERTURE_RUBROS[c.id];
    if (!rule) continue;
    if (rule.any.some((v) => hierarchy.has(v)) || (t.primary && rule.primary?.includes(t.primary))) return c.id;
  }
  return null;
}

/** Filtro SQL (DuckDB) por rubros. Los valores son constantes de este archivo; igual se validan. */
export function taxonomySqlFilter(rubros: readonly string[]): string | null {
  const any = new Set<string>();
  const primary = new Set<string>();
  for (const id of rubros) {
    const rule = OVERTURE_RUBROS[id];
    if (!rule) return null;
    rule.any.forEach((v) => any.add(v));
    rule.primary?.forEach((v) => primary.add(v));
  }
  const all = [...any, ...primary];
  if (!all.length || !all.every((v) => TAXON.test(v))) return null;
  const list = (s: Set<string>) => [...s].map((v) => `'${v}'`).join(", ");
  const parts = [`list_has_any(taxonomy.hierarchy, [${list(any)}])`];
  if (primary.size) parts.push(`taxonomy.primary IN (${list(primary)})`);
  return `(${parts.join(" OR ")})`;
}

/** Rubros pedidos por CLI («cafeteria,restaurante» o «all»). Devuelve null si alguno no existe. */
export function parseRubros(raw: string | null | undefined): string[] | null {
  if (!raw) return null;
  if (raw.trim() === "all") return OSM_CATEGORIES.map((c) => c.id);
  const ids = [...new Set(raw.split(",").map((s) => s.trim()).filter(Boolean))];
  return ids.length && ids.every((id) => osmCategory(id) && OVERTURE_RUBROS[id]) ? ids : null;
}

export type BBox = { xmin: number; ymin: number; xmax: number; ymax: number };

/** «minLon,minLat,maxLon,maxLat». */
export function parseBbox(raw: string | null | undefined): BBox | null {
  if (!raw) return null;
  const n = raw.split(",").map((s) => Number(s.trim()));
  if (n.length !== 4 || n.some((v) => !Number.isFinite(v))) return null;
  const [xmin, ymin, xmax, ymax] = n;
  if (xmin >= xmax || ymin >= ymax || xmin < -180 || xmax > 180 || ymin < -90 || ymax > 90) return null;
  return { xmin, ymin, xmax, ymax };
}

/** Agranda la caja N km por lado (aprox. esférica, suficiente para filtrar). */
export function expandBbox(b: BBox, km: number): BBox {
  if (!(km > 0)) return b;
  const dLat = km / 111.32;
  const midLat = ((b.ymin + b.ymax) / 2) * (Math.PI / 180);
  const dLon = km / (111.32 * Math.max(0.1, Math.cos(midLat)));
  return { xmin: b.xmin - dLon, ymin: b.ymin - dLat, xmax: b.xmax + dLon, ymax: b.ymax + dLat };
}

/** Fila tal como la devuelve la consulta DuckDB del script. */
export type OverturePlace = {
  id: string;
  name: string | null;
  taxonomy: Taxonomy;
  basic_category: string | null;
  confidence: number | null;
  operating_status: string | null;
  websites: readonly string[] | null;
  socials: readonly string[] | null;
  phones: readonly string[] | null;
  emails: readonly string[] | null;
  addresses: readonly { freeform?: string | null; locality?: string | null; region?: string | null; country?: string | null }[] | null;
  sources: readonly { dataset?: string | null; license?: string | null; record_id?: string | null; update_time?: string | null }[] | null;
  lon: number | null;
  lat: number | null;
};

export type SourceRecord = {
  provider: "overture";
  release: string;
  id: string;
  confidence: number | null;
  taxonomy: string | null;
  operating_status: string | null;
  /** Fuente y licencia de cada aporte (meta, Foursquare, Microsoft, AllThePlaces…): para atribuir. */
  sources: { dataset: string; license: string | null; record_id: string | null; update_time: string | null }[];
};

export type OvertureCandidate = LeadInput & {
  overture_id: string;
  lat: number | null;
  lon: number | null;
  web_presence: WebPresence;
  rubro: string;
  source_record: SourceRecord;
};

const GERS = /^[A-Za-z0-9-]{8,64}$/;

/**
 * Registro de Overture → lead. El enlace guardado es la web propia si hay; si no, el primer
 * enlace de redes (cuenta como «sin página»). Contactos inválidos se descartan sin perder el negocio.
 */
export function placeToCandidate(
  p: OverturePlace,
  ctx: { rubros: readonly string[]; region: string | null; city: string | null; release?: string },
): OvertureCandidate | null {
  if (!p || typeof p.id !== "string" || !GERS.test(p.id)) return null;
  const rubro = rubroForTaxonomy(p.taxonomy, ctx.rubros);
  const cat = rubro ? osmCategory(rubro) : null;
  if (!rubro || !cat) return null;
  const links = [...(p.websites ?? []), ...(p.socials ?? [])].filter((u): u is string => typeof u === "string");
  const presence = classifyWebsite(links);
  const link = firstOwnWebsite(links) ?? links.find((u) => linkKind(u) === "social") ?? null;
  const addr = p.addresses?.find((a) => a && (a.country == null || a.country === "AR")) ?? p.addresses?.[0] ?? null;
  const raw = {
    business_name: p.name,
    category: cat.category,
    city: addr?.locality ?? ctx.city,
    region: ctx.region,
    address: addr?.freeform ?? null,
    phone: p.phones?.[0] ?? null,
    email: p.emails?.[0] ?? null,
    website_url: link,
  };
  const r = [raw, { ...raw, phone: null, email: null }, { ...raw, phone: null, email: null, website_url: null }]
    .map((x) => toLeadInput(x))
    .find((x) => "lead" in x);
  if (!r || !("lead" in r)) return null;
  const okCoord = (v: number | null, lim: number) => (typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= lim ? v : null);
  const lat = okCoord(p.lat, 90);
  const lon = okCoord(p.lon, 180);
  return {
    ...r.lead,
    overture_id: p.id,
    lat: lat != null && lon != null ? lat : null,
    lon: lat != null && lon != null ? lon : null,
    // Si el enlace se cayó por inválido, la presencia es la de lo que quedó guardado.
    web_presence: r.lead.website_url ? presence : presence === "own" ? "none" : presence,
    rubro,
    source_record: {
      provider: "overture",
      release: ctx.release ?? OVERTURE_RELEASE,
      id: p.id,
      confidence: typeof p.confidence === "number" ? Math.round(p.confidence * 1000) / 1000 : null,
      taxonomy: p.taxonomy?.primary ?? p.basic_category ?? null,
      operating_status: p.operating_status ?? null,
      sources: (p.sources ?? [])
        .filter((s) => s && typeof s.dataset === "string")
        .slice(0, 8)
        .map((s) => ({ dataset: String(s.dataset), license: s.license ?? null, record_id: s.record_id ?? null, update_time: s.update_time ?? null })),
    },
  };
}

/** Licencias distintas de un conjunto de candidatos, para el resumen de atribución. */
export function licensesOf(cands: readonly { source_record: SourceRecord }[]): string[] {
  const s = new Set<string>();
  for (const c of cands) for (const x of c.source_record.sources) if (x.license) s.add(`${x.dataset} (${x.license})`);
  return [...s].sort();
}
