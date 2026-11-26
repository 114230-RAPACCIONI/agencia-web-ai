import { describe, expect, it } from "vitest";
import { parseRubroNotes, RUBRO_SECTIONS, rubroFile, rubroId, SECTION_MAX } from "@/lib/demos/rubro-notes";
import { loadRubroNotes } from "@/lib/demos/rubro-notes-file";

describe("rubroId", () => {
  it("usa el id de la lista de OSM por rubro, etiqueta o id", () => {
    expect(rubroId("cafetería")).toBe("cafeteria");
    expect(rubroId("Cafetería")).toBe("cafeteria");
    expect(rubroId("Cabañas y alojamiento")).toBe("alojamiento");
    expect(rubroId("odontologia")).toBe("odontologia");
  });

  it("si no está en la lista, arma un id seguro con el texto", () => {
    expect(rubroId("Librería técnica")).toBe("libreria-tecnica");
    expect(rubroId("../../etc/passwd")).toBe("etc-passwd");
    expect(rubroFile(rubroId("../../etc/passwd")!)).toBe("docs/taste/rubro-etc-passwd.md");
  });

  it("sin rubro o con un rubro que no deja id, null", () => {
    expect(rubroId(null)).toBeNull();
    expect(rubroId("   ")).toBeNull();
    expect(rubroId("☕☕")).toBeNull();
    expect(rubroId("a".repeat(41))).toBeNull();
  });
});

describe("parseRubroNotes", () => {
  it("toma solo las secciones estándar, sin importar tildes ni mayúsculas", () => {
    const md = ["# Rubro", "intro", "## Patrones recomendados", "- uno", "## ANTIPATRONES", "- dos", "## Otra cosa", "- no", "## Tratamiento de fotos", ""].join("\n");
    const n = parseRubroNotes(md, "docs/taste/rubro-x.md");
    expect(n.file).toBe("docs/taste/rubro-x.md");
    expect(n.sections).toEqual({ "Patrones recomendados": "- uno", Antipatrones: "- dos" });
  });

  it("recorta una sección larga y lo avisa", () => {
    const n = parseRubroNotes(`## Antipatrones\n${"x".repeat(SECTION_MAX + 50)}`, "f.md");
    expect(n.sections.Antipatrones).toContain("[…recortado: ver el archivo completo]");
    expect(n.sections.Antipatrones!.length).toBeLessThan(SECTION_MAX + 60);
  });
});

describe("loadRubroNotes", () => {
  it("lee el archivo de cafetería del repo con sus cuatro secciones", async () => {
    const r = await loadRubroNotes("cafetería");
    expect(r.id).toBe("cafeteria");
    expect(r.notes?.file).toBe("docs/taste/rubro-cafeteria.md");
    expect(Object.keys(r.notes?.sections ?? {}).sort()).toEqual([...RUBRO_SECTIONS].sort());
  });

  it("un rubro sin archivo devuelve el id sin notas", async () => {
    expect(await loadRubroNotes("rubro inexistente de prueba")).toEqual({ id: "rubro-inexistente-de-prueba", notes: null });
    expect(await loadRubroNotes(null)).toEqual({ id: null, notes: null });
  });
});
