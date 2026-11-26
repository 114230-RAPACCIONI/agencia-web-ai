import { describe, expect, it } from "vitest";
import { LeadIndex, coreName, distanceMeters, normalizeName, phoneKey, type DedupeLead } from "@/lib/leads/dedupe";

const lead = (over: Partial<DedupeLead> = {}): DedupeLead => ({
  id: "l1",
  business_name: "Cabañas Los Aromos",
  city: "Villa General Belgrano",
  phone: null,
  domain: null,
  lat: null,
  lon: null,
  overture_id: null,
  ...over,
});
const cand = (over: Partial<DedupeLead> = {}) => {
  const { id: _id, ...rest } = lead(over);
  void _id;
  return rest;
};

describe("normalización", () => {
  it("nombres sin tildes, signos ni artículos; sin palabras de rubro", () => {
    expect(normalizeName("  Café  del Árbol & Cía. ")).toBe("cafe arbol cia");
    expect(coreName("Cabañas Los Aromos")).toBe("aromos");
    expect(coreName("Los Aromos")).toBe("aromos");
    expect(coreName("Hotel")).toBe("hotel");
  });

  it("teléfonos: últimos 10 dígitos", () => {
    expect(phoneKey("+54 9 3546 52-1877")).toBe(phoneKey("3546 521877"));
    expect(phoneKey("+543546417841")).toBe(phoneKey("03546 417841"));
    expect(phoneKey("1234")).toBeNull();
  });

  it("distancia en metros", () => {
    expect(distanceMeters({ lat: -31.976, lon: -64.559 }, { lat: -31.976, lon: -64.559 })).toBe(0);
    const d = distanceMeters({ lat: -31.976, lon: -64.559 }, { lat: -31.977, lon: -64.559 });
    expect(d).toBeGreaterThan(100);
    expect(d).toBeLessThan(120);
  });
});

describe("LeadIndex", () => {
  it("mismo GERS id: ya importado", () => {
    const idx = new LeadIndex([lead({ overture_id: "ov-00000001" })]);
    expect(idx.find(cand({ overture_id: "ov-00000001", business_name: "Otro" }))).toEqual({ id: "l1", reason: "overture_id" });
  });

  it("dominio o teléfono iguales", () => {
    const idx = new LeadIndex([lead({ domain: "aromos.com.ar", phone: "+54 9 3546 52-1877" })]);
    expect(idx.find(cand({ business_name: "X", domain: "aromos.com.ar" }))?.reason).toBe("domain");
    expect(idx.find(cand({ business_name: "X", phone: "3546521877" }))?.reason).toBe("phone");
  });

  it("mismo nombre: cerca por coordenadas o, sin coordenadas, misma ciudad", () => {
    const idx = new LeadIndex([lead({ lat: -31.976, lon: -64.559 }), lead({ id: "osm", business_name: "Heladería Fridolin", lat: null, lon: null })]);
    expect(idx.find(cand({ business_name: "Los Aromos", lat: -31.9765, lon: -64.5592 }))).toEqual({ id: "l1", reason: "name_near" });
    expect(idx.find(cand({ business_name: "Los Aromos", lat: -32.05, lon: -64.54 }))).toBeNull();
    expect(idx.find(cand({ business_name: "Fridolin", lat: -31.97, lon: -64.55 }))).toEqual({ id: "osm", reason: "name_city" });
    expect(idx.find(cand({ business_name: "Fridolin", city: "Santa Rosa de Calamuchita" }))).toBeNull();
  });

  it("distintos de verdad no se mezclan", () => {
    const idx = new LeadIndex([lead()]);
    expect(idx.find(cand({ business_name: "Cabañas Los Pinos" }))).toBeNull();
  });

  it("add suma lo insertado en la misma corrida", () => {
    const idx = new LeadIndex();
    expect(idx.find(cand({ phone: "3546521877" }))).toBeNull();
    idx.add(lead({ id: "nuevo", phone: "3546521877" }));
    expect(idx.find(cand({ business_name: "Otro", phone: "+5493546521877" }))).toEqual({ id: "nuevo", reason: "phone" });
  });
});
