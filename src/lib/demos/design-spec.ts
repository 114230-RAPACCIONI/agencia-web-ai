/**
 * Dirección de arte de una demo generada (se guarda en `demos.design_spec`).
 * Es un JSON cerrado: solo hex y valores de listas fijas, nunca texto libre ni código.
 * El texto de la página sale de `DemoContent`; el spec solo decide cómo se ve y cómo se mueve.
 */

export const FONT_PAIRS = [
  "grotesk-mono",
  "serif-editorial",
  "geometric-soft",
  "condensed-bold",
  "humanist-warm",
  "mono-technical",
  "display-contrast",
  "neutral-swiss",
] as const;

export const HERO_VARIANTS = ["split", "stacked", "giant-type", "offset", "full-bleed"] as const;

export const SECTION_KINDS = [
  "hero",
  "statement",
  "services-board",
  "services-steps",
  "about-story",
  "numbers-free",
  "contact-cta",
] as const;

/** Qué hace la sección con el scroll. `pin-steps` fija la sección; solo se permite una por página. */
export const SCROLL_BEHAVIORS = [
  "reveal",
  "stagger",
  "parallax-layer",
  "pin-steps",
  "color-shift",
  "progress-draw",
] as const;

export const MOTIFS = ["grid", "lines", "dots", "blocks", "waves", "rings", "none"] as const;

export type FontPair = (typeof FONT_PAIRS)[number];
export type HeroVariant = (typeof HERO_VARIANTS)[number];
export type SectionKind = (typeof SECTION_KINDS)[number];
export type ScrollBehavior = (typeof SCROLL_BEHAVIORS)[number];
export type Motif = (typeof MOTIFS)[number];

export type DesignSpec = {
  palette: { bg: string; surface: string; ink: string; accent: string };
  fontPair: FontPair;
  hero: HeroVariant;
  motif: Motif;
  chapters: { kind: SectionKind; scroll: ScrollBehavior }[];
};

export const MIN_CHAPTERS = 4;
export const MAX_CHAPTERS = 7;
export const MAX_PINNED = 1;

const HEX = /^#[0-9a-f]{6}$/i;

function oneOf<T extends string>(list: readonly T[], v: unknown): T | null {
  return typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T) : null;
}

function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Relación de contraste WCAG entre dos colores #rrggbb. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export type SpecResult = { ok: true; spec: DesignSpec } | { ok: false; error: string };

/**
 * Valida un JSON de la base o de la IA. Rechaza (no "arregla") lo que rompa una regla:
 * el director de arte reintenta con el motivo en vez de recibir algo distinto a lo que pidió.
 */
export function parseDesignSpec(raw: unknown): SpecResult {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const p = (o.palette && typeof o.palette === "object" ? o.palette : {}) as Record<string, unknown>;

  const palette = {} as DesignSpec["palette"];
  for (const k of ["bg", "surface", "ink", "accent"] as const) {
    const v = p[k];
    if (typeof v !== "string" || !HEX.test(v)) return { ok: false, error: `Color inválido: ${k}.` };
    palette[k] = v.toLowerCase();
  }
  if (contrast(palette.ink, palette.bg) < 4.5) return { ok: false, error: "Contraste texto/fondo menor a 4.5:1." };
  if (contrast(palette.ink, palette.surface) < 4.5) return { ok: false, error: "Contraste texto/superficie menor a 4.5:1." };
  if (contrast(palette.accent, palette.bg) < 3) return { ok: false, error: "Contraste acento/fondo menor a 3:1." };

  const fontPair = oneOf(FONT_PAIRS, o.fontPair);
  const hero = oneOf(HERO_VARIANTS, o.hero);
  const motif = oneOf(MOTIFS, o.motif);
  if (!fontPair) return { ok: false, error: "Tipografía fuera de la lista." };
  if (!hero) return { ok: false, error: "Portada fuera de la lista." };
  if (!motif) return { ok: false, error: "Motivo fuera de la lista." };

  const list = Array.isArray(o.chapters) ? o.chapters : [];
  if (list.length < MIN_CHAPTERS || list.length > MAX_CHAPTERS) {
    return { ok: false, error: `Debe tener entre ${MIN_CHAPTERS} y ${MAX_CHAPTERS} capítulos.` };
  }
  const chapters: DesignSpec["chapters"] = [];
  for (const c of list) {
    const r = (c && typeof c === "object" ? c : {}) as Record<string, unknown>;
    const kind = oneOf(SECTION_KINDS, r.kind);
    const scroll = oneOf(SCROLL_BEHAVIORS, r.scroll);
    if (!kind || !scroll) return { ok: false, error: "Capítulo con tipo o scroll fuera de la lista." };
    chapters.push({ kind, scroll });
  }
  if (chapters[0].kind !== "hero") return { ok: false, error: "El primer capítulo debe ser la portada." };
  if (chapters[chapters.length - 1].kind !== "contact-cta") return { ok: false, error: "El último capítulo debe ser el contacto." };
  if (chapters.filter((c) => c.kind === "hero" || c.kind === "contact-cta").length !== 2) {
    return { ok: false, error: "Portada y contacto aparecen una sola vez." };
  }
  if (chapters.filter((c) => c.scroll === "pin-steps").length > MAX_PINNED) {
    return { ok: false, error: `Máximo ${MAX_PINNED} sección fija.` };
  }

  return { ok: true, spec: { palette, fontPair, hero, motif, chapters } };
}
