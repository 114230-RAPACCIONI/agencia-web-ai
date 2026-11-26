/**
 * Resumen de un lead para diseñar su demo a medida en una sesión de Droid o Claude Code.
 * Solo lleva datos cargados o verificados: lo que falta se dice que falta, no se completa.
 */
import { webSignalsFrom } from "@/lib/leads/score";
import { RUBRO_SECTIONS, rubroFile, type RubroLookup } from "./rubro-notes";
import { suggestKey, type CustomPageMeta } from "./signature";

export type BriefLead = {
  business_name: string;
  category: string | null;
  city: string | null;
  region: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website_url: string | null;
  has_website: boolean | null;
};

/** Línea de la idea visual mientras el admin no la escribe; `withVisualIdea` la reemplaza en el texto copiado. */
export const IDEA_PLACEHOLDER = "- (sin escribir: la sesión la define y la anota en PROCESO.md antes de maquetar)";
export const IDEA_MAX = 240;

export const LEVEL_REMINDER =
  "Nivel objetivo: agencia. Usar referencias curadas, motion de biblioteca y pasada de pulido final. Límite de tiempo: 90 minutos.";

const v = (x: string | null | undefined) => (x && x.trim() ? x.trim() : "(no cargado)");

function webLines(hasWebsite: boolean | null, url: string | null, research: unknown): string[] {
  if (hasWebsite === false || !url) return ["- Web propia: no tiene (según la fuente; puede estar desactualizado)."];
  const w = webSignalsFrom(research);
  if (!w) return [`- Web actual: ${url} (sin analizar: correr "Analizar web" en la ficha del lead).`];
  const out = [`- Web actual: ${url}`];
  if (w.responsive === false) out.push("  - Verificado: no se adapta al celular.");
  if (w.https === false) out.push("  - Verificado: abre sin HTTPS.");
  if (w.stale_site === true) out.push("  - Verificado: el sitemap no se actualiza hace 3 años o más.");
  if (w.advertising === true) out.push("  - Verificado: tiene píxel de Google o Meta (invierte en publicidad).");
  return out;
}

function rubroLines(rubro: RubroLookup | null | undefined): string[] {
  const head = "Referencias sugeridas del rubro (notas internas de diseño, no datos del negocio):";
  if (!rubro?.id) return [head, "- El lead no tiene rubro cargado: buscar referencias curadas sin archivo de rubro."];
  if (!rubro.notes) {
    return [head, `- No existe ${rubroFile(rubro.id)}. Crearlo desde docs/taste/_plantilla-rubro.md antes de diseñar.`];
  }
  const found = RUBRO_SECTIONS.filter((s) => rubro.notes!.sections[s]);
  if (!found.length) {
    return [head, `- ${rubro.notes.file} no tiene las secciones estándar. Completarlas desde docs/taste/_plantilla-rubro.md.`];
  }
  const missing = RUBRO_SECTIONS.filter((s) => !rubro.notes!.sections[s]);
  return [
    `${head} ${rubro.notes.file}`,
    ...found.flatMap((s) => ["", `### ${s}`, rubro.notes!.sections[s]!]),
    ...(missing.length ? ["", `Faltan en el archivo: ${missing.join(", ")}.`] : []),
  ];
}

export function buildDesignBrief(opts: {
  demoId: string;
  lead: BriefLead;
  research: unknown;
  pages: CustomPageMeta[];
  rubro?: RubroLookup | null;
}): string {
  const { demoId, lead, research, pages, rubro } = opts;
  const taken = pages.map(
    (p) => `- ${p.key} (${p.category}, ${p.city}${p.sold ? ", VENDIDA" : ""}): ${p.signature.headingFont} / ${p.signature.hero} / ${p.signature.motif}`,
  );
  return [
    `Demo a medida para «${lead.business_name}». Seguí docs/DEMO_A_MEDIDA.md de punta a punta.`,
    "",
    `ID de la demo: ${demoId}`,
    `Clave sugerida de la página: ${suggestKey(lead.business_name)}`,
    "",
    "Datos del lead (lo único que se puede afirmar del negocio; no inventes nada fuera de esto):",
    `- Nombre: ${lead.business_name}`,
    `- Rubro: ${v(lead.category)}`,
    `- Ciudad: ${v(lead.city)}`,
    `- Provincia: ${v(lead.region)}`,
    `- Dirección: ${v(lead.address)}`,
    `- Teléfono: ${v(lead.phone)}`,
    `- Email: ${v(lead.email)}`,
    ...webLines(lead.has_website, lead.website_url, research),
    "",
    "Idea visual (una frase; la página se evalúa contra ella y lo que no la sirve no entra):",
    IDEA_PLACEHOLDER,
    "",
    "Fotos: primero las propias del negocio (las que subió el dueño a su perfil de Google, su web o su Instagram), que el admin descarga en public/demo-assets/custom/<clave>/. Nunca fotos de reseñas de clientes. Si son mediocres, el tratamiento por defecto del rubro (abajo); si no hay, banco curado o imágenes generadas con el aviso de ilustrativas.",
    "",
    ...rubroLines(rubro),
    "",
    taken.length ? "Páginas que ya existen (no repetir su combinación):" : "Todavía no hay páginas a medida registradas.",
    ...taken,
    "",
    LEVEL_REMINDER,
  ].join("\n");
}

/** Texto a copiar con la idea visual que escribió el admin (una línea). Vacía, el resumen queda igual. */
export function withVisualIdea(brief: string, idea: string): string {
  const line = idea.replace(/\s+/g, " ").trim().slice(0, IDEA_MAX);
  return line ? brief.replace(IDEA_PLACEHOLDER, () => `- ${line}`) : brief;
}
