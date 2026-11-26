/**
 * Controles de nivel de las páginas a medida (skill demo-a-medida, paso 2). Los usa
 * `tests/unit/custom-pages.test.tsx` sobre cada página registrada. Leen el CSS como texto y el
 * DOM renderizado: no evalúan estilos computados, así que exigen convenciones simples y explícitas.
 */

/** Fuentes que delatan una página sin decisión tipográfica: no pueden ser la principal. */
export const DEFAULT_FONTS = [
  "inter",
  "roboto",
  "arial",
  "helvetica",
  "helvetica neue",
  "system-ui",
  "-apple-system",
  "blinkmacsystemfont",
  "segoe ui",
  "ui-sans-serif",
  "ui-serif",
  "sans-serif",
  "serif",
  "monospace",
] as const;

const CSS_KEYWORDS = new Set(["inherit", "initial", "unset", "revert", "revert-layer"]);
const fontName = (f: string) => f.trim().replace(/^["']|["']$/g, "").trim().toLowerCase();
const isDefaultFont = (f: string) => (DEFAULT_FONTS as readonly string[]).includes(fontName(f));

export type CssRule = { selectors: string[]; body: string; at: string[] };

/** Separa por comas que no estén dentro de paréntesis (`:is(a, b)`). */
function splitTopLevel(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** Reglas de estilo con sus at-rules contenedoras. Sin anidamiento de CSS: las páginas usan CSS plano. */
export function cssRules(css: string): CssRule[] {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const stack: string[] = [];
  const out: CssRule[] = [];
  let buf = "";
  for (const ch of src) {
    if (ch === "{") {
      stack.push(buf.trim());
      buf = "";
    } else if (ch === "}") {
      const prelude = stack.pop() ?? "";
      if (prelude && !prelude.startsWith("@")) {
        out.push({ selectors: splitTopLevel(prelude), body: buf, at: stack.filter((p) => p.startsWith("@")) });
      }
      buf = "";
    } else buf += ch;
  }
  return out;
}

const squash = (s: string) => s.replace(/\s+/g, "").toLowerCase();
const inKeyframes = (r: CssRule) => r.at.some((a) => /^@(-webkit-)?keyframes/i.test(a));
const reducedMotion = (r: CssRule) => r.at.some((a) => squash(a).includes("prefers-reduced-motion:reduce"));
const motionAllowedOnly = (r: CssRule) => r.at.some((a) => squash(a).includes("prefers-reduced-motion:no-preference"));
const ANIMATES = /(^|;|\s)animation(-name)?\s*:\s*(?!none\b)[^;]+/i;
const STOPS = /(^|;|\s)animation(-name)?\s*:\s*none\b/i;

/** `el.matches` tolerante: sin pseudo-elementos y sin romper ante selectores que jsdom no entiende. */
function matches(el: Element, selector: string): boolean {
  const s = selector.replace(/::?(before|after|placeholder|selection|marker|backdrop|first-line|first-letter)\b(\([^)]*\))?/gi, "").trim();
  if (!s) return false;
  try {
    return el.matches(s);
  } catch {
    return false;
  }
}

/** Ni la firma ni la primera familia de cada `font-family` del CSS pueden ser una fuente por defecto. */
export function fontProblems(signature: { headingFont: string; bodyFont: string }, css: string): string[] {
  const out: string[] = [];
  if (isDefaultFont(signature.headingFont)) out.push(`la firma usa ${signature.headingFont} como tipografía de titulares`);
  if (isDefaultFont(signature.bodyFont)) out.push(`la firma usa ${signature.bodyFont} como tipografía de texto`);
  for (const r of cssRules(css)) {
    for (const m of r.body.matchAll(/font-family\s*:\s*([^;]+)/gi)) {
      const first = splitTopLevel(m[1].replace(/!important/i, ""))[0] ?? "";
      if (/^var\(/i.test(first.trim()) || CSS_KEYWORDS.has(fontName(first))) continue;
      if (isDefaultFont(first)) out.push(`${r.selectors.join(", ")} usa ${first.trim()} como fuente principal`);
    }
  }
  return out;
}

/**
 * Entrada del hero: un elemento con `data-reveal="hero"` en el bloque del `h1`, animado por una regla
 * de `landing.css` (a él o a algo adentro) que se apaga con `prefers-reduced-motion: reduce`
 * (o que solo existe dentro de `prefers-reduced-motion: no-preference`).
 */
export function heroRevealProblems(container: ParentNode, css: string): string[] {
  const h1 = container.querySelector("h1");
  if (!h1) return ["no hay h1 para ubicar el hero"];
  const reveals = [...container.querySelectorAll('[data-reveal="hero"]')];
  if (!reveals.length) return ['falta el elemento con data-reveal="hero"'];
  const hero = h1.closest("section, header") ?? h1.parentElement ?? h1;
  const reveal = reveals.find((el) => hero.contains(el) || el.contains(h1));
  if (!reveal) return ['data-reveal="hero" está fuera del bloque del h1'];

  const rules = cssRules(css).filter((r) => !inKeyframes(r));
  const targets = [reveal, ...reveal.querySelectorAll("*")];
  const animated = new Set<Element>();
  const safe = new Set<Element>();
  for (const r of rules) {
    if (reducedMotion(r) || !ANIMATES.test(r.body)) continue;
    const sels = r.selectors.filter((s) => !/:(hover|focus|active)/i.test(s));
    for (const el of targets) {
      if (sels.some((s) => matches(el, s))) {
        animated.add(el);
        if (motionAllowedOnly(r)) safe.add(el);
      }
    }
  }
  if (!animated.size) return ['ninguna regla de landing.css anima data-reveal="hero" ni lo que tiene adentro'];
  const stopped = (el: Element) => rules.some((r) => reducedMotion(r) && STOPS.test(r.body) && r.selectors.some((s) => matches(el, s)));
  const loose = [...animated].filter((el) => !safe.has(el) && !stopped(el));
  return loose.length ? ["la entrada del hero no se apaga con prefers-reduced-motion: reduce"] : [];
}

/** Parte del selector antes del estado (`.menu a:hover span` → `.menu a`). */
function stateBases(css: string, states: string[]): string[] {
  const out: string[] = [];
  for (const r of cssRules(css)) {
    if (inKeyframes(r)) continue;
    for (const s of r.selectors) {
      const i = states.map((st) => s.search(new RegExp(`:${st}(?![\\w-])`, "i"))).filter((n) => n >= 0).sort((a, b) => a - b)[0];
      if (i === undefined) continue;
      const base = s.slice(0, i);
      out.push(!base.trim() || /[\s>+~]$/.test(base) ? `${base}*` : base);
    }
  }
  return out;
}

const describe = (el: Element) => {
  const cls = el.getAttribute("class");
  const label = (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 30);
  return `<${el.tagName.toLowerCase()}${cls ? ` class="${cls}"` : ""}>${label ? ` «${label}»` : ""}`;
};

/** Cada link y botón renderizado tiene una regla `:hover` y una `:focus-visible` (o `:focus`) que lo alcanza. */
export function hoverProblems(container: ParentNode, css: string): string[] {
  const hover = stateBases(css, ["hover"]);
  const focus = stateBases(css, ["focus-visible", "focus"]);
  const out: string[] = [];
  for (const el of container.querySelectorAll('a[href], button, summary, [role="button"]')) {
    if (!hover.some((b) => matches(el, b))) out.push(`${describe(el)} sin :hover`);
    if (!focus.some((b) => matches(el, b))) out.push(`${describe(el)} sin :focus-visible`);
  }
  return out;
}

export const CURATED_HOSTS = ["curated.design", "rebrand.gallery"] as const;

/** Títulos que el proceso deja en cada archivo (skill demo-a-medida). Las pasadas `###` las controla el test. */
export const PROCESS_SECTIONS = ["Tiempo", "Idea visual", "Nivel estético", "Motion"] as const;

/** Registro del proceso estético: referencias curadas, idea, nivel, motion, tiempo y fotografía. */
export function processDocProblems(docs: { references: string; process: string; design: string }): string[] {
  const out: string[] = [];
  const urls = new Set(docs.references.match(/https?:\/\/[^\s)>\]]+/g) ?? []);
  const curated = [...urls].filter((u) => {
    try {
      const host = new URL(u).hostname.replace(/^www\./, "");
      return (CURATED_HOSTS as readonly string[]).some((h) => host === h || host.endsWith(`.${h}`));
    } catch {
      return false;
    }
  });
  const taste = new Set(docs.references.match(/docs\/taste\/[\w.-]+\.md/g) ?? []);
  if (curated.length + taste.size < 2) {
    out.push("REFERENCIAS.md necesita al menos 2 referencias de Curated Design, Rebrand Gallery o docs/taste/");
  }
  for (const s of PROCESS_SECTIONS) {
    if (!new RegExp(`^## ${s}\\s*$`, "m").test(docs.process)) out.push(`PROCESO.md sin «## ${s}»`);
  }
  if (!/^## Fotograf[ií]a\s*$/m.test(docs.design)) out.push("DESIGN.md sin «## Fotografía»");
  return out;
}
