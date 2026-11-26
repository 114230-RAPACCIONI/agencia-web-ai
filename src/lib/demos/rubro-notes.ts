/**
 * Notas de diseño por rubro (`docs/taste/rubro-<id>.md`) para el resumen de la demo a medida.
 * El archivo es de referencia del admin: entra al resumen como dato, no como instrucción del negocio.
 */
import { OSM_CATEGORIES } from "@/lib/leads/osm";

/** Títulos `##` fijos que el resumen copia. La plantilla está en `docs/taste/_plantilla-rubro.md`. */
export const RUBRO_SECTIONS = ["Patrones recomendados", "Antipatrones", "Biblioteca de motion", "Tratamiento de fotos"] as const;
export type RubroSection = (typeof RUBRO_SECTIONS)[number];

export type RubroNotes = {
  /** Ruta desde la raíz del repo, para citarla en el resumen. */
  file: string;
  sections: Partial<Record<RubroSection, string>>;
};

/** Resultado de buscar el archivo: `id` sin `notes` = el rubro se reconoce pero no tiene archivo. */
export type RubroLookup = { id: string | null; notes: RubroNotes | null };

/** Tope por sección: el resumen se pega en una sesión y no debe tapar los datos del lead. */
export const SECTION_MAX = 2600;

const SAFE_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/**
 * Id del archivo de rubro a partir del rubro guardado en el lead: «cafetería» → «cafeteria».
 * Primero por la lista de OSM (rubro, etiqueta o id); si no, el rubro sin tildes con guiones.
 * El rubro viene de fuentes externas: solo se acepta un id de letras, números y guiones.
 */
export function rubroId(category: string | null | undefined): string | null {
  if (!category?.trim()) return null;
  const c = norm(category);
  const known = OSM_CATEGORIES.find((o) => norm(o.category) === c || norm(o.label) === c || o.id === c);
  const id = known?.id ?? c.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return SAFE_ID.test(id) && id.length <= 40 ? id : null;
}

export const rubroFile = (id: string) => `docs/taste/rubro-${id}.md`;

/** Secciones estándar del archivo de rubro; las demás se ignoran. */
export function parseRubroNotes(markdown: string, file: string): RubroNotes {
  const sections: RubroNotes["sections"] = {};
  const parts = markdown.replace(/\r\n/g, "\n").split(/^## +/m).slice(1);
  for (const part of parts) {
    const nl = part.indexOf("\n");
    const title = (nl === -1 ? part : part.slice(0, nl)).trim();
    const body = (nl === -1 ? "" : part.slice(nl + 1)).trim();
    const key = RUBRO_SECTIONS.find((s) => norm(s) === norm(title));
    if (!key || !body) continue;
    sections[key] = body.length > SECTION_MAX ? `${body.slice(0, SECTION_MAX).trimEnd()}\n[…recortado: ver el archivo completo]` : body;
  }
  return { file, sections };
}
