import { describe, expect, it } from "vitest";
import {
  parseDemoContent,
  parseServicesText,
  servicesToText,
  telHref,
} from "@/lib/demos/content";
import { initialContent, templateForCategory } from "@/lib/demos/templates";

describe("parseDemoContent", () => {
  it("devuelve defaults seguros ante basura", () => {
    const c = parseDemoContent("x");
    expect(c.reviewed).toBe(false);
    expect(c.services).toEqual([]);
    expect(c.ctaLabel).toBe("Contactar");
  });

  it("recorta largos y descarta servicios sin nombre", () => {
    const c = parseDemoContent({
      businessName: "a".repeat(500),
      services: [{ name: "  " }, { name: "Frenos", description: 5 }, null],
    });
    expect(c.businessName).toHaveLength(120);
    expect(c.services).toEqual([{ name: "Frenos", description: "" }]);
  });

  it("solo acepta reviewed === true", () => {
    expect(parseDemoContent({ reviewed: "true" }).reviewed).toBe(false);
    expect(parseDemoContent({ reviewed: true }).reviewed).toBe(true);
  });
});

describe("servicios y teléfono", () => {
  it("ida y vuelta de texto", () => {
    const list = parseServicesText("Frenos: pastillas y discos\n\nAlineación");
    expect(list).toEqual([
      { name: "Frenos", description: "pastillas y discos" },
      { name: "Alineación", description: "" },
    ]);
    expect(parseServicesText(servicesToText(list))).toEqual(list);
  });

  it("telHref limpia y rechaza basura", () => {
    expect(telHref("+54 (341) 555-0000")).toBe("tel:+543415550000");
    expect(telHref("javascript:alert(1)")).toBeNull();
    expect(telHref("")).toBeNull();
  });
});

describe("plantillas", () => {
  it("matchea por rubro y no inventa datos", () => {
    const t = templateForCategory(" Taller Mecánico ");
    expect(t?.id).toBe("taller");
    expect(templateForCategory("panadería")).toBeNull();
    const c = initialContent(
      { business_name: "X", category: "taller mecánico", city: "Rosario", phone: null, address: null },
      t!,
    );
    expect(c.reviewed).toBe(false);
    expect(c.phone).toBe("");
    expect(c.about).toBe("");
  });

  it("demo a medida: sin servicios de ejemplo y sin repetir la ciudad en la dirección", () => {
    const lead = { business_name: "X", category: "cafetería", city: "Villa General Belgrano", phone: "1" };
    const a = initialContent({ ...lead, address: "San Martín 10, Villa General Belgrano" }, null);
    expect(a.services).toEqual([]);
    expect(a.tagline).toBe("cafetería en Villa General Belgrano");
    expect(a.address).toBe("San Martín 10, Villa General Belgrano");
    expect(initialContent({ ...lead, address: "San Martín 10" }, null).address).toBe("San Martín 10, Villa General Belgrano");
  });
});

describe("plantilla barbería", () => {
  it("se elige por rubro, con y sin tildes", () => {
    expect(templateForCategory("Barbería")?.id).toBe("barberia");
    expect(templateForCategory("barberia")?.id).toBe("barberia");
  });
  it("peluquería tiene su propia plantilla", () => {
    expect(templateForCategory("Peluquería")?.id).toBe("peluqueria");
  });
});
