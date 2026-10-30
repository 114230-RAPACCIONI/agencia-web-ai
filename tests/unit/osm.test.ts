import { describe, expect, it } from "vitest";
import { buildQuery, cleanCity, parseElements } from "@/lib/leads/osm";

describe("osm", () => {
  it("limpia la ciudad antes de armar la consulta", () => {
    expect(cleanCity('Rosario"]; out;')).toBe("Rosario out");
    expect(buildQuery("peluqueria", 'x"; drop')).toContain('["name"="x drop"]');
    expect(buildQuery("nada", "Rosario")).toBeNull();
    expect(buildQuery("taller", "Rosario")).toContain("car_repair");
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
    expect(r[0]).toMatchObject({ business_name: "Pelu Sol", address: "Mitre 100", city: "Rosario", has_website: false, osm_id: "node/1" });
    expect(r[1]).toMatchObject({ phone: null, has_website: true });
  });
});
