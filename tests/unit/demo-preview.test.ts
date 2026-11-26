import { describe, expect, it } from "vitest";
import { previewText } from "@/lib/demos/public";

describe("previewText", () => {
  it("usa el nombre y la frase de la demo aprobada", () => {
    const p = previewText({ businessName: "Cabañas del Lago", tagline: "Cabañas frente al lago", address: "Ruta 5 km 3, Santa Rosa de Calamuchita" });
    expect(p.title).toBe("Cabañas del Lago · Propuesta de sitio web");
    expect(p.description).toContain("Cabañas frente al lago");
    expect(p.description).toContain("Cabañas del Lago");
    expect(p.place).toBe("Santa Rosa de Calamuchita");
  });

  it("con contenido vacío o roto no rompe ni inventa", () => {
    const p = previewText(null);
    expect(p.name).toBe("Tu negocio");
    expect(p.tagline).toBe("");
    expect(p.place).toBe("");
    expect(p.description).toBe("Una propuesta de sitio para Tu negocio, para ver desde el celular.");
  });
});
