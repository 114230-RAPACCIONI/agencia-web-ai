import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { render, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/font/local", () => ({ default: () => ({ variable: "font-var", className: "font-cls", style: { fontFamily: "font-family" } }) }));

import { CUSTOM_PAGE_METAS } from "@/components/demo/custom/metas";
import { CUSTOM_PAGE_COMPONENTS } from "@/components/demo/custom/registry";
import { DemoRenderer } from "@/components/demo/render";
import { parseDemoContent } from "@/lib/demos/content";
import { fontProblems, heroRevealProblems, hoverProblems, processDocProblems } from "@/lib/demos/page-checks";
import { checkMeta, clashes } from "@/lib/demos/signature";
import locks from "@/components/demo/custom/locks.json";
import { pageHash } from "../../scripts/page-hash.mjs";

afterEach(cleanup);

const ROOT = path.resolve(__dirname, "../..");
const pageFile = (key: string, name: string) => path.join(ROOT, "src/components/demo/custom", key, name);
const read = (p: string) => (existsSync(p) ? readFileSync(p, "utf8") : "");
/** Todo el CSS propio de la página (en jsdom los imports de CSS no aplican estilos: se lee el texto). */
const pageCss = (key: string) => {
  const dir = path.join(ROOT, "src/components/demo/custom", key);
  return existsSync(dir)
    ? readdirSync(dir).filter((f) => f.endsWith(".css")).sort().map((f) => read(path.join(dir, f))).join("\n")
    : "";
};

/** Pasadas que toda página tiene que anotar en PROCESO.md (skill demo-a-medida, pasos 2.6, 6 y 7). */
const PASADAS = ["typeset", "layout", "colorize", "animate", "adapt", "clarify", "audit", "critique", "harden", "optimize", "polish", "detect", "pulido-final"];

const full = {
  reviewed: true,
  businessName: "Negocio de Prueba",
  tagline: "Frase de prueba",
  about: "Texto de prueba sobre el lugar.",
  services: [{ name: "Servicio uno", description: "Detalle" }, { name: "Servicio dos", description: "" }],
  hours: "Lunes a viernes, 9 a 18",
  phone: "+54 351 000 0000",
  whatsapp: "5493510000000",
  address: "Calle de prueba 123",
  ctaLabel: "Escribir",
};

describe("registro de páginas a medida", () => {
  it("cada página registrada tiene componente y viceversa", () => {
    expect(CUSTOM_PAGE_METAS.map((m) => m.key).sort()).toEqual(Object.keys(CUSTOM_PAGE_COMPONENTS).sort());
  });

  it("las claves no se repiten", () => {
    const keys = CUSTOM_PAGE_METAS.map((m) => m.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("todas las firmas están completas", () => {
    expect(CUSTOM_PAGE_METAS.flatMap(checkMeta)).toEqual([]);
  });

  it("ninguna página se parece demasiado a otra", () => {
    expect(clashes(CUSTOM_PAGE_METAS)).toEqual([]);
  });

  for (const m of CUSTOM_PAGE_METAS) {
    it(`${m.key}: tiene el proceso de diseño registrado (skill demo-a-medida)`, () => {
      const product = read(pageFile(m.key, "PRODUCT.md"));
      expect(product, "falta PRODUCT.md").toMatch(/^## Platform/m);

      const refs = read(pageFile(m.key, "REFERENCIAS.md"));
      const urls = new Set(refs.match(/https?:\/\/[^\s)>\]]+/g) ?? []);
      expect(urls.size, "REFERENCIAS.md necesita al menos 5 referencias con URL").toBeGreaterThanOrEqual(5);
      expect(refs, "REFERENCIAS.md sin la salida de UI UX Pro Max").toMatch(/^## Pro Max/m);
      expect(refs, "REFERENCIAS.md sin lo que hace todo el rubro").toMatch(/^## Lo que hace todo el rubro/m);

      const proceso = read(pageFile(m.key, "PROCESO.md"));
      const faltan = PASADAS.filter((p) => !new RegExp(`^### ${p}\\b`, "m").test(proceso));
      expect(faltan, "pasadas de impeccable sin anotar en PROCESO.md").toEqual([]);

      const design = read(pageFile(m.key, "DESIGN.md"));
      expect(design, "falta DESIGN.md").not.toBe("");
      expect(processDocProblems({ references: refs, process: proceso, design })).toEqual([]);
    });

    it(`${m.key}: tipografía elegida, entrada del hero y hover y foco en cada link y botón`, () => {
      const css = pageCss(m.key);
      expect(css, "falta landing.css").not.toBe("");
      expect(fontProblems(m.signature, css)).toEqual([]);
      const { container } = render(<DemoRenderer template={null} content={full} customPage={m.key} />);
      expect(heroRevealProblems(container, css)).toEqual([]);
      expect(hoverProblems(container, css)).toEqual([]);
    });

    it(`${m.key}: muestra los datos de la demo, un solo h1 y el aviso de imágenes si corresponde`, () => {
      const { container, getAllByText } = render(<DemoRenderer template={null} content={full} customPage={m.key} />);
      expect(container.querySelectorAll("h1")).toHaveLength(1);
      expect(getAllByText(/Negocio de Prueba/i).length).toBeGreaterThan(0);
      expect(container.textContent).toContain("Servicio uno");
      expect(container.textContent).toContain("Calle de prueba 123");
      expect(container.querySelector('a[href^="https://wa.me/5493510000000"]')).not.toBeNull();
      const illustrative = container.textContent?.includes("Imágenes ilustrativas") ?? false;
      expect(illustrative).toBe(m.signature.imagery === "generated" || m.signature.imagery === "stock");
    });

    it(`${m.key}: con contenido vacío no inventa secciones ni se rompe`, () => {
      const { container } = render(<DemoRenderer template={null} content={parseDemoContent({ businessName: "Solo Nombre" })} customPage={m.key} />);
      expect(container.querySelectorAll("h1")).toHaveLength(1);
      expect(container.querySelectorAll("li")).toHaveLength(0);
      expect(container.querySelector('a[href^="tel:"], a[href^="https://wa.me"]')).toBeNull();
    });
  }

  it("las páginas congeladas no cambiaron (un cambio va en una clave nueva)", () => {
    const root = path.resolve(__dirname, "../..");
    const keys = CUSTOM_PAGE_METAS.map((m) => m.key);
    for (const [key, hash] of Object.entries(locks as Record<string, string>)) {
      expect(keys, `${key} está en locks.json pero no en el registro`).toContain(key);
      expect(pageHash(root, key), `${key} cambió después de congelarse`).toBe(hash);
    }
  });

  it("una clave desconocida avisa en vez de mostrar otra página", () => {
    const { container } = render(<DemoRenderer template={null} content={full} customPage="no-existe-v1" />);
    expect(container.textContent).toContain("no encontrada");
  });
});
