import { describe, expect, it } from "vitest";
import { cssRules, fontProblems, heroRevealProblems, hoverProblems, processDocProblems } from "@/lib/demos/page-checks";

const dom = (html: string) => {
  const el = document.createElement("div");
  el.innerHTML = html;
  return el;
};

const HERO = `<section class="p-hero"><div class="p-hero__in" data-reveal="hero"><h1>Café <span class="p-line">Prueba</span></h1></div></section>`;
const STOP = `@media (prefers-reduced-motion: reduce) { .p-hero [data-reveal="hero"] { animation: none; } }`;

describe("cssRules", () => {
  it("separa selectores, ignora comentarios y recuerda las at-rules", () => {
    const rules = cssRules(`/* .no { color: red } */
      .a, .b:is(.c, .d) { color: red; }
      @media (max-width: 600px) { .e { color: blue; } }
      @keyframes up { from { opacity: 0; } to { opacity: 1; } }`);
    expect(rules[0].selectors).toEqual([".a", ".b:is(.c, .d)"]);
    expect(rules.find((r) => r.selectors[0] === ".e")?.at).toEqual(["@media (max-width: 600px)"]);
    expect(rules.some((r) => r.selectors.includes(".no"))).toBe(false);
    expect(rules.filter((r) => r.at[0]?.startsWith("@keyframes")).map((r) => r.selectors[0])).toEqual(["from", "to"]);
  });
});

describe("fontProblems", () => {
  const sig = { headingFont: "Fraunces", bodyFont: "Literata" };

  it("acepta fuentes elegidas, variables y familias genéricas de respaldo", () => {
    expect(fontProblems(sig, `.p { font-family: var(--font-body), serif; } .q { font-family: "Fraunces", serif; } .r { font-family: inherit; }`)).toEqual([]);
  });

  it("rechaza una fuente por defecto en la firma", () => {
    expect(fontProblems({ ...sig, bodyFont: "Inter" }, "")).toEqual(["la firma usa Inter como tipografía de texto"]);
    expect(fontProblems({ headingFont: "Roboto", bodyFont: "Literata" }, "")).toHaveLength(1);
  });

  it("rechaza una fuente por defecto como primera familia del CSS, con o sin comillas", () => {
    expect(fontProblems(sig, `.p-btn { font-family: "Helvetica Neue", Arial, sans-serif; }`)).toEqual([
      '.p-btn usa "Helvetica Neue" como fuente principal',
    ]);
    expect(fontProblems(sig, `.p input { font-family: system-ui !important; }`)).toHaveLength(1);
    expect(fontProblems(sig, `.p { font-family: sans-serif; }`)).toHaveLength(1);
  });
});

describe("heroRevealProblems", () => {
  it("acepta la entrada animada en CSS y apagada con reduced-motion", () => {
    const css = `@keyframes rise { from { opacity: 0; transform: translateY(1rem); } }
      .p-hero [data-reveal="hero"] { animation: rise 900ms cubic-bezier(.2,.7,.2,1) both; }
      ${STOP}`;
    expect(heroRevealProblems(dom(HERO), css)).toEqual([]);
  });

  it("acepta la animación de algo adentro si solo existe con prefers-reduced-motion: no-preference", () => {
    const css = `@media (prefers-reduced-motion: no-preference) { .p-line { animation: rise 1s both; } }`;
    expect(heroRevealProblems(dom(HERO), css)).toEqual([]);
  });

  it("acepta el apagado general de la página con * dentro de reduced-motion", () => {
    const css = `.p-line { animation-name: rise; } @media (prefers-reduced-motion: reduce) { .p-hero * { animation: none !important; } }`;
    expect(heroRevealProblems(dom(HERO), css)).toEqual([]);
  });

  it("pide el atributo, que esté en el bloque del h1 y que haya una regla que lo anime", () => {
    expect(heroRevealProblems(dom(`<section><h1>Café</h1></section>`), "")).toEqual(['falta el elemento con data-reveal="hero"']);
    expect(heroRevealProblems(dom(`<section><h1>Café</h1></section><section><p data-reveal="hero">x</p></section>`), "")).toEqual([
      'data-reveal="hero" está fuera del bloque del h1',
    ]);
    expect(heroRevealProblems(dom(HERO), `.p-hero [data-reveal="hero"] { opacity: 1; }`)).toEqual([
      'ninguna regla de landing.css anima data-reveal="hero" ni lo que tiene adentro',
    ]);
    expect(heroRevealProblems(dom(`<p>sin h1</p>`), "")).toEqual(["no hay h1 para ubicar el hero"]);
  });

  it("una animación solo de hover no cuenta como entrada", () => {
    expect(heroRevealProblems(dom(HERO), `.p-hero [data-reveal="hero"]:hover { animation: wobble 1s; }`)).toHaveLength(1);
  });

  it("rechaza una entrada que sigue con reduced-motion, también si se apaga otro elemento", () => {
    expect(heroRevealProblems(dom(HERO), `.p-hero [data-reveal="hero"] { animation: rise 1s both; }`)).toEqual([
      "la entrada del hero no se apaga con prefers-reduced-motion: reduce",
    ]);
    expect(heroRevealProblems(dom(HERO), `.p-line { animation: rise 1s both; } ${STOP}`)).toEqual([
      "la entrada del hero no se apaga con prefers-reduced-motion: reduce",
    ]);
  });
});

describe("hoverProblems", () => {
  const HTML = `<nav><a class="p-link" href="#menu">Menú</a><button class="p-btn" type="button">Abrir</button></nav>`;

  it("acepta reglas por clase, por elemento y generales con :is()", () => {
    const wrapped = dom(`<main class="p">${HTML}</main>`);
    expect(hoverProblems(wrapped, `.p-link:hover span, .p-btn:hover { color: red; } .p :is(a, button):focus-visible { outline: 2px solid; }`)).toEqual([]);
    expect(hoverProblems(wrapped, `.p a:hover, .p button:hover { color: red; } .p :focus-visible { outline: 2px solid; }`)).toEqual([]);
  });

  it("nombra cada link o botón sin hover o sin foco", () => {
    const problems = hoverProblems(dom(HTML), `.p-link:hover { color: red; } .p-link:focus-visible { outline: 2px solid; }`);
    expect(problems).toEqual(['<button class="p-btn"> «Abrir» sin :hover', '<button class="p-btn"> «Abrir» sin :focus-visible']);
  });

  it("ignora links sin href", () => {
    expect(hoverProblems(dom(`<a name="x">ancla</a>`), "")).toEqual([]);
  });
});

describe("processDocProblems", () => {
  const PROCESS = ["## Tiempo", "inicio 10:00", "## Idea visual", "frase", "## Nivel estético", "x", "## Motion", "y"].join("\n");
  const good = {
    references: "- https://www.curated.design/sites/uno\n- docs/taste/rubro-cafeteria.md\n- https://example.com",
    process: PROCESS,
    design: "# Sistema\n## Fotografía\nVelo cálido.",
  };

  it("acepta el proceso completo", () => {
    expect(processDocProblems(good)).toEqual([]);
    expect(processDocProblems({ ...good, references: "https://rebrand.gallery/a https://www.curated.design/b" })).toEqual([]);
  });

  it("solo cuenta galerías curadas reales o archivos de docs/taste/", () => {
    const refs = "https://curated.design.example.com/a https://example.com/curated.design https://www.curated.design/b";
    expect(processDocProblems({ ...good, references: refs })).toEqual([
      "REFERENCIAS.md necesita al menos 2 referencias de Curated Design, Rebrand Gallery o docs/taste/",
    ]);
  });

  it("nombra cada sección que falta", () => {
    expect(processDocProblems({ ...good, process: "## Tiempo\n### Motion", design: "## Fotos" })).toEqual([
      "PROCESO.md sin «## Idea visual»",
      "PROCESO.md sin «## Nivel estético»",
      "PROCESO.md sin «## Motion»",
      "DESIGN.md sin «## Fotografía»",
    ]);
  });
});
