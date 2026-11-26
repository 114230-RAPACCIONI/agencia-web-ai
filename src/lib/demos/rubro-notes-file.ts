/** Lectura del archivo de rubro en el servidor. Sin archivo (o sin poder leerlo), null: el resumen lo dice. */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseRubroNotes, rubroFile, rubroId, type RubroLookup } from "./rubro-notes";

export async function loadRubroNotes(category: string | null | undefined): Promise<RubroLookup> {
  const id = rubroId(category);
  if (!id) return { id: null, notes: null };
  const file = rubroFile(id);
  try {
    // Ruta fija hasta docs/taste: con la ruta entera variable, el build incluye todo el proyecto en el servidor.
    const md = await readFile(path.join(process.cwd(), "docs", "taste", `rubro-${id}.md`), "utf8");
    return { id, notes: parseRubroNotes(md, file) };
  } catch {
    return { id, notes: null };
  }
}
