/**
 * Dedupe entre fuentes (OSM, Overture, carga manual). Orden de confianza: id de la misma fuente,
 * dominio propio, teléfono y por último nombre normalizado cerca (coordenadas) o en la misma ciudad.
 */

export type DedupeLead = {
  id: string;
  business_name: string;
  city: string | null;
  phone: string | null;
  domain: string | null;
  lat: number | null;
  lon: number | null;
  overture_id: string | null;
};

export type DedupeCandidate = Omit<DedupeLead, "id">;

export type DuplicateReason = "overture_id" | "domain" | "phone" | "name_near" | "name_city";
export type Duplicate = { id: string; reason: DuplicateReason };

/** Distancia máxima para considerar que dos fichas con el mismo nombre son el mismo local. */
export const NEAR_METERS = 250;

const STOP = new Set(["el", "la", "los", "las", "de", "del", "y", "e", "the", "and"]);
/** Palabras de rubro que una fuente pone y la otra no («Cabañas Los Aromos» = «Los Aromos»). */
const GENERIC = new Set([
  "cabana", "cabanas", "complejo", "hotel", "hostel", "hosteria", "posada", "apart", "aparts",
  "restaurante", "restaurant", "resto", "cafe", "cafeteria", "bar", "parrilla", "pizzeria", "heladeria", "panaderia",
  "peluqueria", "barberia", "inmobiliaria", "veterinaria", "optica", "consultorio", "clinica", "estudio", "centro",
]);

export function normalizeName(s: string | null | undefined): string {
  return String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " y ")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((w) => w && !STOP.has(w))
    .join(" ");
}

/** Nombre sin palabras de rubro; si no queda nada, el nombre normalizado completo. */
export function coreName(s: string | null | undefined): string {
  const n = normalizeName(s);
  const core = n.split(" ").filter((w) => !GENERIC.has(w)).join(" ");
  return core.length >= 3 ? core : n;
}

/** Últimos 10 dígitos: iguala +54 9 3546…, 03546… y 3546…. Menos de 8 dígitos no es comparable. */
export function phoneKey(p: string | null | undefined): string | null {
  const d = String(p ?? "").replace(/\D/g, "");
  return d.length >= 8 ? d.slice(-10) : null;
}

export function distanceMeters(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6_371_000;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const hasCoords = (x: { lat: number | null; lon: number | null }): x is { lat: number; lon: number } =>
  typeof x.lat === "number" && typeof x.lon === "number";

/** Índice en memoria de los leads existentes; `add` suma los que se van insertando en la misma corrida. */
export class LeadIndex {
  private byOverture = new Map<string, string>();
  private byDomain = new Map<string, string>();
  private byPhone = new Map<string, string>();
  private byName = new Map<string, DedupeLead[]>();

  constructor(leads: readonly DedupeLead[] = []) {
    leads.forEach((l) => this.add(l));
  }

  add(l: DedupeLead) {
    if (l.overture_id) this.byOverture.set(l.overture_id, l.id);
    if (l.domain) this.byDomain.set(l.domain, l.id);
    const p = phoneKey(l.phone);
    if (p && !this.byPhone.has(p)) this.byPhone.set(p, l.id);
    const k = coreName(l.business_name);
    if (k) this.byName.set(k, [...(this.byName.get(k) ?? []), l]);
  }

  find(c: DedupeCandidate): Duplicate | null {
    if (c.overture_id) {
      const id = this.byOverture.get(c.overture_id);
      if (id) return { id, reason: "overture_id" };
    }
    if (c.domain) {
      const id = this.byDomain.get(c.domain);
      if (id) return { id, reason: "domain" };
    }
    const p = phoneKey(c.phone);
    if (p) {
      const id = this.byPhone.get(p);
      if (id) return { id, reason: "phone" };
    }
    const same = this.byName.get(coreName(c.business_name)) ?? [];
    for (const l of same) {
      if (hasCoords(l) && hasCoords(c)) {
        if (distanceMeters(l, c) <= NEAR_METERS) return { id: l.id, reason: "name_near" };
        continue;
      }
      // Sin coordenadas en alguno de los dos (los leads de OSM viejos no las guardaban): misma ciudad.
      if (l.city && c.city && normalizeName(l.city) === normalizeName(c.city)) return { id: l.id, reason: "name_city" };
    }
    return null;
  }
}
