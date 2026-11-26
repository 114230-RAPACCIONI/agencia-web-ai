import { describe, expect, it } from "vitest";
import { buildDesignBrief, IDEA_MAX, IDEA_PLACEHOLDER, LEVEL_REMINDER, withVisualIdea, type BriefLead } from "@/lib/demos/brief";
import { RUBRO_SECTIONS } from "@/lib/demos/rubro-notes";
import { loadRubroNotes } from "@/lib/demos/rubro-notes-file";
import type { CustomPageMeta } from "@/lib/demos/signature";

const lead: BriefLead = {
  business_name: "Peluquería Lumbre",
  category: "peluquería",
  city: "Villa General Belgrano",
  region: "Córdoba",
  address: null,
  phone: "+5493546000000",
  email: null,
  website_url: null,
  has_website: false,
};
const page: CustomPageMeta = {
  key: "cafe-norte-v1",
  business: "Café Norte",
  category: "cafetería",
  city: "Rosario",
  sold: "2026-01-10",
  signature: {
    headingFont: "Fraunces",
    bodyFont: "Inter",
    palette: { bg: "#f4efe6", ink: "#1f1b16", accent: "#a8481f" },
    hero: "type-behind-subject",
    heroNote: "Taza recortada delante del nombre.",
    motif: "vapor",
    sections: ["hero", "menu", "contact"],
    imagery: "generated",
  },
};

describe("resumen de diseño", () => {
  it("lleva los datos del lead y marca lo que falta sin completarlo", () => {
    const b = buildDesignBrief({ demoId: "d1", lead, research: null, pages: [] });
    expect(b).toContain("ID de la demo: d1");
    expect(b).toContain("peluqueria-lumbre-v1");
    expect(b).toContain("- Dirección: (no cargado)");
    expect(b).toContain("- Email: (no cargado)");
    expect(b).toContain("Web propia: no tiene");
    expect(b).toContain("docs/DEMO_A_MEDIDA.md");
    expect(b).toContain("Todavía no hay páginas a medida");
  });

  it("solo menciona problemas de la web que estén verificados", () => {
    const withSite = { ...lead, has_website: true, website_url: "https://lumbre.example" };
    const b = buildDesignBrief({
      demoId: "d1",
      lead: withSite,
      research: { https: { value: false, confidence: "verified" }, responsive: { value: false, confidence: "guess" } },
      pages: [],
    });
    expect(b).toContain("abre sin HTTPS");
    expect(b).not.toContain("celular");
    expect(buildDesignBrief({ demoId: "d1", lead: withSite, research: null, pages: [] })).toContain("sin analizar");
  });

  it("lista las páginas existentes y marca las vendidas", () => {
    const b = buildDesignBrief({ demoId: "d1", lead, research: null, pages: [page] });
    expect(b).toContain("cafe-norte-v1 (cafetería, Rosario, VENDIDA): Fraunces / type-behind-subject / vapor");
  });
  it("sin archivo de rubro pide crearlo desde la plantilla, y sin rubro lo dice", () => {
    const b = buildDesignBrief({ demoId: "d1", lead, research: null, pages: [], rubro: { id: "peluqueria", notes: null } });
    expect(b).toContain("No existe docs/taste/rubro-peluqueria.md. Crearlo desde docs/taste/_plantilla-rubro.md");
    const none = buildDesignBrief({ demoId: "d1", lead: { ...lead, category: null }, research: null, pages: [], rubro: { id: null, notes: null } });
    expect(none).toContain("El lead no tiene rubro cargado");
    expect(buildDesignBrief({ demoId: "d1", lead, research: null, pages: [] })).toContain("El lead no tiene rubro cargado");
  });

  it("copia las secciones del archivo de rubro y avisa las que faltan", () => {
    const rubro = {
      id: "cafeteria",
      notes: { file: "docs/taste/rubro-cafeteria.md", sections: { "Patrones recomendados": "- Carta como tipografía", Antipatrones: "- Granos flotando" } },
    };
    const b = buildDesignBrief({ demoId: "d1", lead, research: null, pages: [], rubro });
    expect(b).toContain("Referencias sugeridas del rubro (notas internas de diseño, no datos del negocio): docs/taste/rubro-cafeteria.md");
    expect(b).toContain("### Patrones recomendados\n- Carta como tipografía");
    expect(b).toContain("### Antipatrones\n- Granos flotando");
    expect(b).toContain("Faltan en el archivo: Biblioteca de motion, Tratamiento de fotos.");
    expect(buildDesignBrief({ demoId: "d1", lead, research: null, pages: [], rubro: { ...rubro, notes: { ...rubro.notes, sections: {} } } })).toContain(
      "no tiene las secciones estándar",
    );
  });

  it("con el archivo real de cafetería trae las cuatro secciones", async () => {
    const b = buildDesignBrief({ demoId: "d1", lead, research: null, pages: [], rubro: await loadRubroNotes("cafetería") });
    for (const s of RUBRO_SECTIONS) expect(b).toContain(`### ${s}`);
    expect(b).not.toContain("Faltan en el archivo");
  });

  it("deja la idea visual para completar y la reemplaza en una sola línea acotada", () => {
    const b = buildDesignBrief({ demoId: "d1", lead, research: null, pages: [] });
    expect(b).toContain(IDEA_PLACEHOLDER);
    expect(withVisualIdea(b, "   ")).toBe(b);
    const withIdea = withVisualIdea(b, "  La carta escrita\n a tiza  sobre pizarra $& ");
    expect(withIdea).toContain("- La carta escrita a tiza sobre pizarra $&");
    expect(withIdea).not.toContain(IDEA_PLACEHOLDER);
    const long = withVisualIdea(b, "x".repeat(IDEA_MAX + 100));
    expect(long).toContain(`- ${"x".repeat(IDEA_MAX)}\n`);
    expect(long).not.toContain("x".repeat(IDEA_MAX + 1));
  });

  it("termina con el recordatorio de nivel y tiempo", () => {
    const b = buildDesignBrief({ demoId: "d1", lead, research: null, pages: [page] });
    expect(b.endsWith(LEVEL_REMINDER)).toBe(true);
    expect(LEVEL_REMINDER).toContain("90 minutos");
  });
});
