import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { TEMPLATES } from "@/lib/demos/templates";

const doc = readFileSync(path.resolve(__dirname, "../../docs/DEMO_REGISTRY.md"), "utf8");

/** Filas de la tabla "Plantillas": id (col 2) y titular (col 4). */
const rows = doc
  .split("\n")
  .filter((l) => /^\| .+ \| `[a-z0-9]+` \|/.test(l))
  .map((l) => l.split("|").map((c) => c.trim()))
  .map((c) => ({ id: c[2].replace(/`/g, ""), headline: c[4] }));

describe("registro de demos", () => {
  it("cada plantilla de TEMPLATES tiene fila en el registro y viceversa", () => {
    expect(rows.map((r) => r.id).sort()).toEqual(TEMPLATES.map((t) => t.id).sort());
  });

  it("dos plantillas no comparten tipografía de titular", () => {
    const heads = rows.map((r) => r.headline);
    expect(new Set(heads).size).toBe(heads.length);
  });

  it("ninguna categoría se repite entre plantillas", () => {
    const all = TEMPLATES.flatMap((t) => t.categories);
    expect(new Set(all).size).toBe(all.length);
  });

  it("toda plantilla nueva tiene su docs/taste/rubro-<id>.md con imágenes y decisiones", () => {
    // Deuda histórica: estas plantillas se hicieron sin referencia. No se agregan más a esta lista.
    const LEGACY = ["barberia", "peluqueria", "taller", "constructora", "inmobiliaria", "clinica", "hotel", "industrial", "b2b", "electrica", "marca"];
    const missing = TEMPLATES.map((t) => t.id)
      .filter((id) => !LEGACY.includes(id))
      .filter((id) => {
        const f = path.resolve(__dirname, `../../docs/taste/rubro-${id}.md`);
        if (!existsSync(f)) return true;
        const md = readFileSync(f, "utf8");
        return !["## Referencias", "## Decisiones", "## Imágenes", "## Límites"].every((h) => md.includes(h));
      });
    expect(missing).toEqual([]);
  });
});
