// @vitest-environment node
import { vi } from "vitest";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DemoRenderer } from "@/components/demo/render";
import { FONT_MAP } from "@/components/demo/generated/fonts";
import { FONT_PAIRS, HERO_VARIANTS, type DesignSpec } from "@/lib/demos/design-spec";

vi.mock("next/font/local", () => ({
  default: () => ({ className: "f", variable: "v", style: { fontFamily: "TestFont" } }),
}));

const spec: DesignSpec = {
  palette: { bg: "#0b1020", surface: "#141b33", ink: "#f4f6ff", accent: "#5eead4" },
  fontPair: "grotesk-mono",
  hero: "split",
  motif: "grid",
  chapters: [
    { kind: "hero", scroll: "reveal" },
    { kind: "statement", scroll: "reveal" },
    { kind: "services-steps", scroll: "pin-steps" },
    { kind: "numbers-free", scroll: "stagger" },
    { kind: "contact-cta", scroll: "reveal" },
  ],
};

const content = {
  reviewed: true,
  businessName: "Soporte Norte",
  tagline: "Reparamos tu equipo",
  about: "",
  services: [{ name: "Reparación de notebooks", description: "" }],
  hours: "",
  phone: "1155551234",
  whatsapp: "",
  address: "",
  ctaLabel: "Llamar",
};

describe("motor generativo", () => {
  it("renderiza el contenido real y omite capítulos sin datos", () => {
    const html = renderToString(<DemoRenderer template={null} content={content} designSpec={spec} />);
    expect(html).toContain("Soporte Norte");
    expect(html).toContain("Reparación de notebooks");
    expect(html).not.toContain("Quiénes somos");
    expect(html).toContain("tel:1155551234");
  });

  it("un spec inválido no renderiza la demo generada", () => {
    const html = renderToString(<DemoRenderer template={null} content={content} designSpec={{ ...spec, hero: "x" }} />);
    expect(html).not.toContain("Soporte Norte");
  });

  it("cada portada y cada par tipográfico renderiza", () => {
    for (const hero of HERO_VARIANTS) {
      expect(renderToString(<DemoRenderer template={null} content={content} designSpec={{ ...spec, hero }} />)).toContain("Soporte Norte");
    }
    for (const p of FONT_PAIRS) expect(FONT_MAP[p].display.family).toBeTruthy();
  });
});
