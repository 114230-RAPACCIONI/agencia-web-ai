---
name: demo-a-medida
description: Diseñar la página a medida de un lead (demo única para ese negocio). Usar siempre que se diseñe, rehaga o pula una página en src/components/demo/custom/<clave>/, o cuando se pegue un "resumen para diseñar" del panel.
---

# Demo a medida

Cada demo es una página única para un negocio. Esta agencia vende diferenciación: ninguna página sale de una plantilla ni se parece a otra del mismo rubro. Este proceso es obligatorio y los tests `tests/unit/custom-pages.test.tsx` y `tests/unit/page-checks.test.tsx` verifican que haya quedado registrado.

Reglas del repo que mandan sobre todo lo de abajo: `CLAUDE.md`, `docs/DEMO_A_MEDIDA.md` y `docs/DEMO_ANTIPATRONES.md`. Del negocio solo se afirma lo que dice el resumen del lead; nada de reseñas, premios, años ni precios inventados.

## Nivel y tiempo

- Nivel objetivo: agencia (Curated Design, Rebrand Gallery, ProfitizeBuild, motionprompts.dev). Se llega con referencias curadas y movimiento de biblioteca, no con diseño improvisado.
- Meta durante el piloto: **90 minutos por demo**. Anotá en `PROCESO.md`, sección `## Tiempo`, la hora de inicio, la de fin y en qué paso se fue el tiempo. Es una medición: si se pasa, se anota, no se recorta el proceso por su cuenta.
- El resumen del panel trae las notas del rubro (`docs/taste/rubro-<id>.md`: patrones, antipatrones, biblioteca de motion y tratamiento de fotos) y, si el admin la escribió, la idea visual. Si el rubro no tiene archivo, se crea primero desde `docs/taste/_plantilla-rubro.md`.

## Archivos de cada página

En `src/components/demo/custom/<clave>/`:

| Archivo | Qué es |
|---|---|
| `PRODUCT.md` | Verdad del negocio para impeccable (paso 4). Solo datos del resumen. |
| `REFERENCIAS.md` | Referencias curadas, investigación del rubro y salida de UI UX Pro Max (pasos 2.1 y 3). |
| `PROCESO.md` | Tiempo, idea visual, nivel estético, motion, dirección y cada pasada de impeccable con lo que cambió, pulido final incluido. |
| `DESIGN.md` | Sistema visual de la página, escrito al final por el documentador de impeccable, con la sección `## Fotografía`. |
| `meta.ts`, `landing.tsx`, `landing.css` | La página. |
| `.impeccable/` | Maquetas, specs y capturas de trabajo. No va a git ni al hash de la página. |

Para impeccable, la carpeta de la página es el proyecto: `impeccable context --target src/components/demo/custom/<clave>/landing.tsx` toma ese `PRODUCT.md` y ese `DESIGN.md`.

## 1. Rubro y acción

Definí el rubro concreto y **la acción que viene a hacer el visitante de ese rubro** (ver la carta y escribir por WhatsApp, reservar mesa, pedir turno, consultar disponibilidad). La página tiene que dejar hacer esa acción desde la primera pantalla.

## 2. Proceso estético (obligatorio, en este orden)

### 2.1 Referencias curadas (`REFERENCIAS.md`)
- **Al menos 5 referencias**, y **al menos 2 son secciones puntuales** sacadas de galerías curadas: Curated Design (https://curated.design/sections/, filtrar por tipo: hero, catalog, contacts, footer), Rebrand Gallery (https://www.rebrand.gallery/, solo identidad: tipografía, paleta, marca) o los sitios del archivo del rubro en `docs/taste/`. El test cuenta las URLs de esas dos galerías y las rutas `docs/taste/` citadas.
- Las demás pueden salir de ProfitizeBuild (https://es.profitizebuild.com/), Awwwards, SiteInspire o las mejores webs reales del rubro. **Prohibido** que "búsquedas genéricas de landing pages del rubro" sean la única fuente.
- Cada referencia lleva su URL, **el elemento específico que se adapta** (portada, tipografía display, patrón de galería, tratamiento de fotos, ritmo de una sección) y qué se evita. Se toma oficio de un elemento, nunca el sitio completo, su layout ni sus textos.
- Cerrá con `## Lo que hace todo el rubro` (la página que el rubro siempre hace): eso es lo que esta página no puede ser.

### 2.2 Una sola idea visual (`PROCESO.md`, `## Idea visual`)
- Antes de maquetar, la idea central en **una frase** (ej.: «el calor de la madera y el fuego como hilo visual»). Si el resumen trae la del admin, se parte de esa.
- La página se evalúa contra esa frase: un elemento que no la sirve no entra. Anotá lo que se descartó por eso.

### 2.3 Nivel estético explícito (`PROCESO.md`, `## Nivel estético`)
- Tipografía display con carácter para el nombre y los títulos. **Nunca Inter, Roboto, Arial, Helvetica ni system-ui** como fuente principal (ni en la firma ni como primera familia del CSS: lo verifica el test). Fuentes desde `src/components/demo/kit/fonts.ts`.
- Espaciado generoso, más aire del que parece natural, con **una sola escala** (anotala: ej. 8, 16, 24, 40, 64, 104 px).
- **Tres niveles de jerarquía como máximo** por sección.
- Paleta de **hasta 4 colores** con un acento dominante. Anotá los hex y cuál es el acento.

### 2.4 Motion de biblioteca (`PROCESO.md`, `## Motion`)
- Todo movimiento sale de la `Biblioteca de motion` del archivo del rubro o de un componente gratis de motionprompts.dev (https://motionprompts.dev/) o de `docs/ui-prompts/`. **Prohibido** animar "a mano" sin una referencia. Cada animación de `## Motion` lleva su origen (URL) y su traducción.
- Los prompts de motionprompts están escritos para GSAP: se **traducen a CSS** (`@keyframes`, `animation-timeline: view()`/`scroll()` dentro de `@supports`) o a framer-motion, que ya está instalado. GSAP, Lenis o three.js son dependencias nuevas: se confirman antes. Los componentes premium no se usan (son pagos).
- **Mínimo**: entrada del hero en CSS sobre el elemento con `data-reveal="hero"` (va sin JavaScript para que se vea al cargar en el celular), hover y `:focus-visible` en todo elemento clickeable y una transición suave entre secciones. El test verifica los dos primeros.
- **Máximo: 3 tipos de animación por página** (entrada, scroll ligado, bucle de ambiente, etc.). Los estados de hover y foco no cuentan como tipo. El exceso de movimiento es un antipatrón documentado en `docs/taste/rubro-cafeteria.md`.
- Nada secuestra el scroll. Con `prefers-reduced-motion: reduce`, todo en su estado final y legible.

### 2.5 Fotografía como decisión de diseño (`DESIGN.md`, `## Fotografía`)
- Evaluá las fotos disponibles del negocio **antes de maquetar**: nitidez, luz, tamaño, coherencia entre sí.
- Si son buenas: recorte consistente por sección y una sola corrección de color. Si son mediocres: el diseño las contempla con tratamiento (recorte consistente, velo, duotono) o se usa el banco curado del rubro como **plan por defecto**, no como excepción. Sin fotos: banco curado o imágenes generadas, con `IllustrativeNote`.
- Anotá la decisión y el porqué en `DESIGN.md`. El tratamiento por defecto de cada rubro está en su archivo de `docs/taste/`.

### 2.6 Pulido final de agencia (`PROCESO.md`, `### pulido-final`, unos 20 minutos)
Antes de entregar, con capturas a 390 px primero y después a 1440 px. Cada punto se marca y se anota lo que se corrigió:
- [ ] Contraste AA (4.5:1) en todo texto sobre imagen, medido sobre la parte más clara.
- [ ] Hover y foco visibles en todos los interactivos.
- [ ] Espaciado consistente con la escala única de 2.3.
- [ ] Ninguna fuente por defecto visible (tampoco en botones, inputs ni el pie).
- [ ] La página tiene sentido mostrada solo en el celular: el dueño la va a ver ahí primero.

## 3. UI UX Pro Max (`REFERENCIAS.md`, sección `## Pro Max`)

```bash
python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<rubro> <estilo> <ciudad>" --design-system -p "<Negocio>" -f markdown
python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<rubro>" --domain landing
python3 .claude/skills/ui-ux-pro-max/scripts/search.py "scroll animation parallax" --domain ux
python3 .claude/skills/ui-ux-pro-max/scripts/search.py "image font animation" --stack nextjs
```

Copiá lo útil (patrón, reglas de UX, anti-patrones) y anotá qué se descarta y por qué. Pro Max es guía: si choca con impeccable (lista de fuentes gastadas, calibración contra estéticas de IA), con el paso 2 o con las reglas del repo, gana impeccable, el paso 2 o el repo.

## 4. impeccable init (`PRODUCT.md`)

`impeccable context --target src/components/demo/custom/<clave>/landing.tsx` y seguí `reference/init.md`. Usuarios, propósito y restricciones salen del resumen del lead. Lo que no está en el resumen se marca como no confirmado. Plataforma: `web`.

## 5. Dirección y maquetas (impeccable new-work)

- `impeccable concept-seed --scope direction --mode persuade` y seguí lo que imprime. Las direcciones salen de la idea visual (2.2), del mundo del negocio y de las referencias curadas, nunca de la página típica del rubro.
- Antes de elegir, leé las firmas de las páginas existentes (`metas.ts`): la nueva no puede caer cerca de ninguna.
- Camino de construcción: **imagen primero** (decisión de Tomi). Se generan las maquetas, se aprueba una y el código se mide contra ella con `impeccable build-phase` (spec, plates, hero, sections, motion, responsive). La fase motion usa solo lo anotado en `## Motion`.
- Elección de dirección y de maqueta: Tomi la delegó ("elegí vos"). Se registra en `PROCESO.md` con la evidencia de por qué.

## 6. Pasadas de impeccable sobre `landing.tsx` y `landing.css`

Cada una se corre leyendo su `reference/<comando>.md` y se anota en `PROCESO.md` (`### <comando>`) con lo que encontró y lo que cambió (o "sin cambios" y por qué):

`typeset`, `layout`, `colorize`, `animate`, `adapt`, `clarify`, `audit`, `critique`, `harden`, `optimize`, `polish`.

`animate` no agrega movimiento fuera de la biblioteca ni pasa el máximo de 3 tipos. Según lo que diga `critique`: `bolder`, `quieter`, `distill`, `delight` u `overdrive`.

## 7. Cierre

- `impeccable detect --json src/components/demo/custom/<clave>` una vez (`### detect` en `PROCESO.md`), y se arregla lo mecánico.
- Pulido final de agencia (2.6), anotado en `### pulido-final`.
- Revisión final con un revisor nuevo (subagente sin el historial) siguiendo `reference/degraded/finish-reviewer.md`, con capturas 1440 y 390.
- Documentador: escribe `DESIGN.md` de la página, con `## Fotografía`.

## 8. Registro y verificación del repo

Como dice `docs/DEMO_A_MEDIDA.md`: firma en `meta.ts`, línea en `metas.ts` y `registry.tsx`, `ORIGEN.md` de las imágenes, capturas 1200 y 390 de cada sección, la miniatura `thumb.jpg` del panel, lint, typecheck, test, build. Al publicar en producción: `node scripts/lock-page.mjs <clave>`.

Lo que verifica el test por página: proceso documentado (referencias curadas, idea visual, nivel estético, motion, tiempo, cada pasada, pulido final, fotografía), firma completa y sin parecido, fuentes que no son por defecto, entrada del hero con `data-reveal="hero"` en CSS y apagada con reduced-motion, hover y foco en cada link y botón, un solo `h1` y nada inventado con contenido vacío. El máximo de 3 tipos de animación y la escala de espaciado se revisan en el pulido final; el test no los mide.
