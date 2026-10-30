import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/local", () => ({ default: () => ({ variable: "font-var", className: "font-cls", style: { fontFamily: "font-family" } }) }));

import { DemoRenderer } from "@/components/demo/render";
import { TEMPLATES } from "@/lib/demos/templates";

const FULL = {
  reviewed: true,
  businessName: "Nombre Muy Largo de Negocio Sociedad Anónima",
  tagline: "Rubro en Rosario",
  about: "Estamos en una calle real 123.",
  services: [
    { name: "Uno", description: "Detalle" },
    { name: "Dos", description: "" },
    { name: "Tres", description: "" },
    { name: "Cuatro", description: "" },
    { name: "Cinco", description: "" },
  ],
  hours: "Lunes a viernes, 9 a 18 h\nSábado, 9 a 13 h",
  phone: "+54 341 555-0000",
  whatsapp: "5493415550000",
  address: "Calle Real 123, Rosario",
  ctaLabel: "Llamar",
};
const EMPTY = { businessName: "A" };

describe.each(TEMPLATES.map((t) => t.id))("plantilla %s", (id) => {
  it("renderiza con contenido completo", () => {
    const html = renderToStaticMarkup(<DemoRenderer template={id} content={FULL} />);
    expect(html).toContain("Calle Real 123");
    expect(html).toContain("tel:");
  });

  it("renderiza sin teléfono, servicios ni dirección", () => {
    const html = renderToStaticMarkup(<DemoRenderer template={id} content={EMPTY} />);
    expect(html.length).toBeGreaterThan(200);
    expect(html).not.toContain("undefined");
  });
});
