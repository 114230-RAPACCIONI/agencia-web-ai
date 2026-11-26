import { describe, expect, it } from "vitest";
import { OSM_CATEGORIES } from "@/lib/leads/osm";
import {
  OVERTURE_PLACES,
  OVERTURE_RUBROS,
  expandBbox,
  licensesOf,
  parseBbox,
  parseRubros,
  placeToCandidate,
  rubroForTaxonomy,
  taxonomySqlFilter,
  type OverturePlace,
} from "@/lib/leads/overture";

const tax = (...hierarchy: string[]) => ({ primary: hierarchy.at(-1), hierarchy });

describe("mapeo de rubros a Overture", () => {
  it("cada rubro de OSM tiene su regla, con valores de taxonomía válidos", () => {
    expect(Object.keys(OVERTURE_RUBROS).sort()).toEqual(OSM_CATEGORIES.map((c) => c.id).sort());
    for (const [id, rule] of Object.entries(OVERTURE_RUBROS)) {
      expect(rule.any.length + (rule.primary?.length ?? 0), id).toBeGreaterThan(0);
      for (const v of [...rule.any, ...(rule.primary ?? [])]) expect(v).toMatch(/^[a-z0-9_]+$/);
    }
  });

  it("asigna el rubro por la jerarquía, con subtipos", () => {
    expect(rubroForTaxonomy(tax("food_and_drink", "restaurant", "european_restaurant", "mediterranean_restaurant", "italian_restaurant", "pizza_restaurant"))).toBe("restaurante");
    expect(rubroForTaxonomy(tax("food_and_drink", "casual_eatery", "cafe"))).toBe("cafeteria");
    expect(rubroForTaxonomy(tax("food_and_drink", "non_alcoholic_beverage_venue", "coffee_shop"))).toBe("cafeteria");
    expect(rubroForTaxonomy(tax("lodging", "private_lodging", "holiday_rental_home"))).toBe("alojamiento");
    expect(rubroForTaxonomy(tax("lodging", "cabin"))).toBe("alojamiento");
    expect(rubroForTaxonomy(tax("lifestyle_services", "personal_or_beauty_service", "barber"))).toBe("barberia");
    expect(rubroForTaxonomy(tax("lifestyle_services", "personal_or_beauty_service", "hair_salon"))).toBe("peluqueria");
    expect(rubroForTaxonomy(tax("food_and_drink", "casual_eatery", "dessert_shop", "ice_cream_shop"))).toBe("heladeria");
    expect(rubroForTaxonomy(tax("health_care", "outpatient_care_facility", "dental_clinic", "orthodontics"))).toBe("odontologia");
  });

  it("«lodging» genérico es alojamiento solo como primary; un hotel no", () => {
    expect(rubroForTaxonomy({ primary: "lodging", hierarchy: ["lodging"] })).toBe("alojamiento");
    expect(rubroForTaxonomy(tax("lodging", "hotel"))).toBe("hotel");
    expect(rubroForTaxonomy(tax("lodging", "hotel"), ["alojamiento"])).toBeNull();
  });

  it("respeta los rubros pedidos y descarta lo que no mapea", () => {
    expect(rubroForTaxonomy(tax("food_and_drink", "restaurant"), ["cafeteria"])).toBeNull();
    expect(rubroForTaxonomy(tax("lodging", "campground"))).toBeNull();
    expect(rubroForTaxonomy(null)).toBeNull();
  });

  it("arma el filtro SQL solo con constantes", () => {
    const sql = taxonomySqlFilter(["cafeteria", "alojamiento"]);
    expect(sql).toContain("list_has_any(taxonomy.hierarchy, ['cafe', 'coffee_shop', 'cabin'");
    expect(sql).toContain("taxonomy.primary IN ('lodging')");
    expect(taxonomySqlFilter(["restaurante"])).toBe("(list_has_any(taxonomy.hierarchy, ['restaurant']))");
    expect(taxonomySqlFilter(["no_existe"])).toBeNull();
    expect(taxonomySqlFilter([])).toBeNull();
  });

  it("parsea rubros, bbox y release", () => {
    expect(parseRubros("cafeteria, restaurante,cafeteria")).toEqual(["cafeteria", "restaurante"]);
    expect(parseRubros("all")).toHaveLength(OSM_CATEGORIES.length);
    expect(parseRubros("cafeteria,pizzeria")).toBeNull();
    expect(parseRubros("")).toBeNull();
    expect(parseBbox("-64.75,-32.30,-64.35,-31.80")).toEqual({ xmin: -64.75, ymin: -32.3, xmax: -64.35, ymax: -31.8 });
    expect(parseBbox("-64.35,-32.30,-64.75,-31.80")).toBeNull();
    expect(parseBbox("1,2,3")).toBeNull();
    const big = expandBbox({ xmin: -64.6, ymin: -32, xmax: -64.5, ymax: -31.9 }, 1);
    expect(big.ymin).toBeCloseTo(-32.009, 3);
    expect(big.xmin).toBeLessThan(-64.61);
    expect(OVERTURE_PLACES("2026-11-18.0")).toBe("s3://overturemaps-us-west-2/release/2026-11-18.0/theme=places/type=place/*");
  });
});

const place = (over: Partial<OverturePlace> = {}): OverturePlace => ({
  id: "68b10e37-9b28-45a8-ac8a-115186f2a238",
  name: "Los Fioretti",
  taxonomy: tax("food_and_drink", "restaurant"),
  basic_category: "restaurant",
  confidence: 0.9335,
  operating_status: null,
  websites: null,
  socials: ["https://www.facebook.com/101649517985609"],
  phones: ["+543546417841"],
  emails: null,
  addresses: [{ freeform: "Costanera 262", locality: "Villa Ciudad Parque Los Reartes", region: null, country: "AR" }],
  sources: [{ dataset: "meta", license: "CDLA-Permissive-2.0", record_id: "101649517985609", update_time: "2026-11-02T00:00:00.000Z" }],
  lon: -64.565,
  lat: -31.903,
  ...over,
});
const ctx = { rubros: ["restaurante", "cafeteria"], region: "Córdoba", city: "Villa General Belgrano" };

describe("placeToCandidate", () => {
  it("convierte un registro con solo Facebook en lead sin página", () => {
    const c = placeToCandidate(place(), ctx)!;
    expect(c).toMatchObject({
      business_name: "Los Fioretti",
      category: "restaurante",
      city: "Villa Ciudad Parque Los Reartes",
      region: "Córdoba",
      address: "Costanera 262",
      phone: "+543546417841",
      website_url: "https://www.facebook.com/101649517985609",
      domain: null,
      has_website: false,
      web_presence: "social_only",
      overture_id: "68b10e37-9b28-45a8-ac8a-115186f2a238",
      lat: -31.903,
      lon: -64.565,
      rubro: "restaurante",
    });
    expect(c.source_record).toMatchObject({ provider: "overture", release: "2026-11-18.0", confidence: 0.934 });
    expect(c.source_record.sources[0]).toEqual({ dataset: "meta", license: "CDLA-Permissive-2.0", record_id: "101649517985609", update_time: "2026-11-02T00:00:00.000Z" });
    expect(licensesOf([c])).toEqual(["meta (CDLA-Permissive-2.0)"]);
  });

  it("prefiere la web propia sobre las redes", () => {
    const c = placeToCandidate(place({ websites: ["https://wa.me/549", "http://www.fioretti.com.ar/"] }), ctx)!;
    expect(c).toMatchObject({ website_url: "http://www.fioretti.com.ar/", domain: "fioretti.com.ar", has_website: true, web_presence: "own" });
  });

  it("sin enlaces es none; contactos inválidos se descartan sin perder el negocio", () => {
    const c = placeToCandidate(place({ socials: null, phones: ["123"], emails: ["no-es-mail"] }), ctx)!;
    expect(c).toMatchObject({ web_presence: "none", phone: null, email: null, website_url: null });
  });

  it("sin localidad usa la ciudad pedida; coordenadas fuera de rango no se guardan", () => {
    const c = placeToCandidate(place({ addresses: null, lat: 200 }), ctx)!;
    expect(c).toMatchObject({ city: "Villa General Belgrano", address: null, lat: null, lon: null });
  });

  it("descarta lo que no es de los rubros, sin nombre o sin id válido", () => {
    expect(placeToCandidate(place({ taxonomy: tax("lodging", "hotel") }), ctx)).toBeNull();
    expect(placeToCandidate(place({ name: null }), ctx)).toBeNull();
    expect(placeToCandidate(place({ id: "x'; drop" }), ctx)).toBeNull();
  });
});
