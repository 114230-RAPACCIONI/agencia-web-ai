/**
 * Firma visual de una página a medida. Sirve para que dos negocios nunca reciban la misma página
 * con otros colores: el test de firmas compara todas contra todas y frena las que se parecen.
 */

/** Composición de la portada, en un vocabulario fijo para poder comparar. */
export const HERO_KINDS = [
  "type-behind-subject",
  "type-over-image",
  "split-image",
  "full-bleed-photo",
  "object-centerpiece",
  "editorial-columns",
  "typographic-only",
  "collage",
  "video-loop",
  "scroll-sequence",
] as const;

export const PAGE_SECTIONS = [
  "hero",
  "statement",
  "services",
  "menu",
  "gallery",
  "about",
  "process",
  "team",
  "hours",
  "location",
  "faq",
  "booking",
  "contact",
] as const;

/** De dónde salen las imágenes. "generated" y "stock" obligan a avisar que son ilustrativas. */
export const IMAGERY = ["owner", "generated", "stock", "none"] as const;

export type HeroKind = (typeof HERO_KINDS)[number];
export type PageSection = (typeof PAGE_SECTIONS)[number];
export type Imagery = (typeof IMAGERY)[number];

export type PageSignature = {
  headingFont: string;
  bodyFont: string;
  palette: { bg: string; ink: string; accent: string };
  hero: HeroKind;
  /** La portada en una frase, para quien diseñe la siguiente. */
  heroNote: string;
  /** Motivo visual principal (forma, textura o animación que identifica a la página). */
  motif: string;
  sections: PageSection[];
  imagery: Imagery;
};

export type CustomPageMeta = {
  /** Clave con versión, ej. "lumbre-v1". Cambiar la página = clave nueva = aprobación nueva. */
  key: string;
  business: string;
  category: string;
  city: string;
  signature: PageSignature;
  /** Fecha (AAAA-MM-DD) en que el negocio compró: su firma queda reservada. */
  sold?: string;
};

export const KEY_FORMAT = /^[a-z0-9]+(-[a-z0-9]+)*-v[0-9]+$/;

/** Umbral de parecido entre dos páginas cualquiera, y uno más estricto contra páginas vendidas. */
export const MAX_SIMILARITY = 3;
export const MAX_SIMILARITY_SOLD = 2;

const HEX = /^#[0-9a-f]{6}$/i;

function lab(hex: string): [number, number, number] {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = rgb.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const xyz = [
    (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047,
    r * 0.2126 + g * 0.7152 + b * 0.0722,
    (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883,
  ].map((v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116));
  return [116 * xyz[1] - 16, 500 * (xyz[0] - xyz[1]), 200 * (xyz[1] - xyz[2])];
}

/** Distancia perceptual (CIE76). Menos de ~12 se ve como "el mismo color" a simple vista. */
export function colorDistance(a: string, b: string): number {
  const [x, y] = [lab(a), lab(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

const SAME_COLOR = 12;
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export type Similarity = { score: number; shared: string[] };

/** Cuánto se parecen dos firmas: cada rasgo compartido suma según cuánto pesa a la vista. */
export function similarity(a: PageSignature, b: PageSignature): Similarity {
  const shared: string[] = [];
  let score = 0;
  const add = (label: string, points: number) => {
    shared.push(label);
    score += points;
  };
  if (norm(a.headingFont) === norm(b.headingFont)) add("tipografía de titulares", 3);
  if (norm(a.bodyFont) === norm(b.bodyFont)) add("tipografía de texto", 1);
  if (a.hero === b.hero) add("composición de portada", 3);
  if (norm(a.motif) === norm(b.motif)) add("motivo", 2);
  if (colorDistance(a.palette.accent, b.palette.accent) < SAME_COLOR) add("color de acento", 2);
  if (colorDistance(a.palette.bg, b.palette.bg) < SAME_COLOR) add("color de fondo", 1);
  if (a.sections.join(",") === b.sections.join(",")) add("orden de secciones", 2);
  return { score, shared };
}

/** Errores de forma de una entrada del registro (vacío = válida). */
export function checkMeta(m: CustomPageMeta): string[] {
  const errors: string[] = [];
  const s = m.signature;
  if (!KEY_FORMAT.test(m.key)) errors.push(`${m.key}: la clave debe ser "nombre-v1".`);
  if (!m.business.trim() || !m.category.trim() || !m.city.trim()) errors.push(`${m.key}: faltan negocio, rubro o ciudad.`);
  if (!s.headingFont.trim() || !s.bodyFont.trim() || !s.motif.trim() || !s.heroNote.trim()) {
    errors.push(`${m.key}: la firma está incompleta.`);
  }
  for (const c of [s.palette.bg, s.palette.ink, s.palette.accent]) {
    if (!HEX.test(c)) errors.push(`${m.key}: color inválido ${c}.`);
  }
  if (!HERO_KINDS.includes(s.hero)) errors.push(`${m.key}: portada fuera de la lista.`);
  if (!IMAGERY.includes(s.imagery)) errors.push(`${m.key}: origen de imágenes fuera de la lista.`);
  if (s.sections[0] !== "hero" || !s.sections.includes("contact")) errors.push(`${m.key}: empieza en "hero" y tiene "contact".`);
  if (s.sections.some((x) => !PAGE_SECTIONS.includes(x))) errors.push(`${m.key}: sección fuera de la lista.`);
  if (new Set(s.sections).size !== s.sections.length) errors.push(`${m.key}: sección repetida.`);
  if (m.sold && !/^\d{4}-\d{2}-\d{2}$/.test(m.sold)) errors.push(`${m.key}: "sold" va como AAAA-MM-DD.`);
  return errors;
}

/** Pares de páginas que se parecen demasiado. Contra una página vendida el umbral es más estricto. */
export function clashes(pages: CustomPageMeta[]): string[] {
  const out: string[] = [];
  const base = (k: string) => k.replace(/-v[0-9]+$/, "");
  for (let i = 0; i < pages.length; i++) {
    for (let j = i + 1; j < pages.length; j++) {
      const [a, b] = [pages[i], pages[j]];
      // Versiones de la misma página (lumbre-v1 y lumbre-v2) pueden parecerse: son el mismo cliente.
      if (base(a.key) === base(b.key)) continue;
      const sim = similarity(a.signature, b.signature);
      const max = a.sold || b.sold ? MAX_SIMILARITY_SOLD : MAX_SIMILARITY;
      if (sim.score > max) out.push(`${a.key} y ${b.key} comparten ${sim.shared.join(", ")} (${sim.score} > ${max}).`);
    }
  }
  return out;
}

/** La página se diseñó para este negocio: se compara el nombre sin tildes, mayúsculas ni signos. */
export function pageFitsLead(page: CustomPageMeta, businessName: string): boolean {
  return norm(page.business) === norm(businessName);
}

/** Clave sugerida a partir del nombre del negocio: "Peluquería Lumbre" → "peluqueria-lumbre-v1". */
export function suggestKey(business: string): string {
  const slug = norm(business).split(" ").filter(Boolean).slice(0, 5).join("-").slice(0, 60).replace(/-+$/, "");
  return `${slug || "demo"}-v1`;
}
