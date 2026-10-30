import { describe, expect, it } from "vitest";
import { templateForCategory } from "@/lib/demos/templates";

describe("templateForCategory", () => {
  it("coincide exacto, sin importar tildes ni mayúsculas", () => {
    expect(templateForCategory("Peluquería")?.id).toBe("peluqueria");
    expect(templateForCategory("BARBERIA")?.id).toBe("barberia");
    expect(templateForCategory("peluquería y barbería")?.id).toBe("peluqueria");
  });
  it("encuentra el alias dentro de un rubro más largo", () => {
    expect(templateForCategory("Cafetería y pastelería")?.id).toBe("cafeteria");
    expect(templateForCategory("Estudio de pilates reformer")?.id).toBe("pilates");
    expect(templateForCategory("Taller mecánico Don Pepe")?.id).toBe("taller");
  });
  it("no matchea por parecido vago ni por pedazos de palabra", () => {
    expect(templateForCategory("Panadería")).toBeNull();
    expect(templateForCategory("Cafeterías")).toBeNull();
    expect(templateForCategory("hotelero")).toBeNull();
    expect(templateForCategory("")).toBeNull();
    expect(templateForCategory(null)).toBeNull();
  });
});
