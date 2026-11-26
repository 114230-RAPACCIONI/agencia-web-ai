import { describe, expect, it } from "vitest";
import { templateForCategory } from "@/lib/demos/templates";
import { OSM_CATEGORIES, PROVINCES, buildQuery, cleanCity, parseElements } from "@/lib/leads/osm";

describe("osm", () => {
  it("limpia la ciudad antes de armar la consulta", () => {
    expect(cleanCity('Rosario"]; out;')).toBe("Rosario out");
    expect(buildQuery("peluqueria", 'x"; drop')).toContain('["name"="x drop"]');
    expect(buildQuery("nada", "Rosario")).toBeNull();
    expect(buildQuery("taller", "Rosario")).toContain("car_repair");
  });

  it("con provincia busca la ciudad dentro de ella; un código desconocido no arma consulta", () => {
    const q = buildQuery("alojamiento", "Santa Rosa de Calamuchita", "AR-X")!;
    expect(q).toContain('area["ISO3166-2"="AR-X"]->.p;');
    expect(q).toContain('area["name"="Santa Rosa de Calamuchita"]["boundary"="administrative"](area.p)->.a;');
    expect(buildQuery("alojamiento", "Rosario")).toContain("(area.ar)->.a;");
    expect(buildQuery("alojamiento", "Rosario", "AR-Ñ")).toBeNull();
    expect(buildQuery("alojamiento", "Rosario", 'AR-X"];')).toBeNull();
  });

  it("une todos los filtros del rubro en una sola consulta", () => {
    const q = buildQuery("barberia", "Rosario")!;
    expect(q).toContain('nwr["shop"="hairdresser"]["hairdresser"="barber"]["name"](area.a);');
    expect(q).toContain('nwr["shop"="hairdresser"]["name"~"barber",i]["name"](area.a);');
    // Las barberías no aparecen también como peluquerías.
    expect(buildQuery("peluqueria", "Rosario")).toContain('["hairdresser"!="barber"]["name"!~"barber",i]');
  });

  it("cada rubro de búsqueda cae en la plantilla esperada o en el motor generativo", () => {
    const expected: Record<string, string | null> = {
      peluqueria: "peluqueria",
      barberia: "barberia",
      taller: "taller",
      cafeteria: "cafeteria",
      hotel: "hotel",
      alojamiento: "hotel",
      clinica: "clinica",
      inmobiliaria: "inmobiliaria",
      constructora: "constructora",
      industrial: "industrial",
      b2b: "b2b",
      electrica: "electrica",
      marca: "marca",
      pilates: "pilates",
      restaurante: null,
      heladeria: null,
      panaderia: null,
      estetica: null,
      odontologia: null,
      veterinaria: null,
      optica: null,
    };
    expect(OSM_CATEGORIES.map((c) => c.id).sort()).toEqual(Object.keys(expected).sort());
    for (const c of OSM_CATEGORIES) {
      expect(templateForCategory(c.category)?.id ?? null, c.id).toBe(expected[c.id]);
    }
  });

  it("las 24 jurisdicciones tienen código ISO único", () => {
    expect(PROVINCES).toHaveLength(24);
    expect(new Set(PROVINCES.map((p) => p.code)).size).toBe(24);
    for (const p of PROVINCES) expect(p.code).toMatch(/^AR-[A-Z]$/);
  });

  it("convierte elementos y descarta contactos inválidos sin perder el negocio", () => {
    const r = parseElements(
      [
        { type: "node", id: 1, tags: { name: "Pelu Sol", phone: "+54 341 4123456", "addr:street": "Mitre", "addr:housenumber": "100" } },
        { type: "node", id: 2, tags: { name: "Pelu Mala", phone: "123", website: "https://pelu.com.ar" } },
        { type: "node", id: 3, tags: { phone: "+54 341 4123456" } },
        { type: "node", id: 4, tags: { name: "Pelu Sol", "addr:street": "Mitre", "addr:housenumber": "100" } },
      ],
      "peluqueria",
      "Rosario",
    );
    expect(r).toHaveLength(2);
    expect(r[0]).toMatchObject({ business_name: "Pelu Sol", address: "Mitre 100", city: "Rosario", region: null, has_website: false, osm_id: "node/1" });
    expect(r[1]).toMatchObject({ phone: null, has_website: true });
  });

  it("guarda la provincia elegida salvo que OSM traiga la suya", () => {
    const r = parseElements(
      [
        { type: "way", id: 7, tags: { name: "Cabañas del Lago" } },
        { type: "node", id: 8, tags: { name: "Hostería Sur", "addr:province": "Córdoba", "contact:whatsapp": "+54 9 3546 412345" } },
      ],
      "alojamiento",
      "Santa Rosa de Calamuchita",
      "AR-X",
    );
    expect(r[0]).toMatchObject({ category: "alojamiento", region: "Córdoba", osm_id: "way/7" });
    expect(r[1]).toMatchObject({ region: "Córdoba", phone: "+54 9 3546 412345" });
  });

  it("guarda coordenadas (nodo o centro de la vía) y trata Instagram como sin web", () => {
    const r = parseElements(
      [
        { type: "node", id: 1, lat: -31.97, lon: -64.56, tags: { name: "Café Uno", website: "https://instagram.com/cafeuno" } },
        { type: "way", id: 2, center: { lat: -31.98, lon: -64.55 }, tags: { name: "Café Dos" } },
        { type: "node", id: 3, lat: "x", lon: -64.55, tags: { name: "Café Tres" } },
      ],
      "cafeteria",
      "Villa General Belgrano",
    );
    expect(r[0]).toMatchObject({ lat: -31.97, lon: -64.56, has_website: false, domain: null, website_url: "https://instagram.com/cafeuno" });
    expect(r[1]).toMatchObject({ lat: -31.98, lon: -64.55 });
    expect(r[2]).toMatchObject({ lat: null, lon: null });
  });
});
