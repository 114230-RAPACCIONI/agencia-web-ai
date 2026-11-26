# Rubro: cafetería

Notas de diseño para las páginas a medida de cafeterías. Las cuatro secciones con título fijo (`Patrones recomendados`, `Antipatrones`, `Biblioteca de motion`, `Tratamiento de fotos`) se copian al resumen de diseño de cada demo (`src/lib/demos/rubro-notes.ts`): mantener los títulos tal cual y cada sección breve. Estructura para otros rubros: `docs/taste/_plantilla-rubro.md`.

## Patrones recomendados
- Acción del visitante: ver qué hay y llegar o escribir. La primera pantalla lleva un solo botón principal (WhatsApp o «Cómo llegar») y el horario a la vista; el estado «abierto ahora» solo si `content.hours` se puede leer (`src/lib/demos/hours.ts`).
- Orden que funciona: portada con la acción, carta, el lugar, horario y ubicación, contacto. Sección sin dato del lead, sección que no se muestra.
- Referencias curadas (anotar en `REFERENCIAS.md` el elemento puntual que se adapta, no el sitio):
  - Curated Design, secciones por tipo: portadas https://curated.design/sections/type/hero/, catálogos para la carta https://curated.design/sections/type/catalog/, contacto https://curated.design/sections/type/contacts/.
  - Rebrand Gallery https://www.rebrand.gallery/: solo identidad (tipografía display, paleta, marca), no estructura de página.
  - Ya revisadas en los pilotos borrados (abrirlas de nuevo y anotar qué se toma): Escape Coffee https://www.awwwards.com/sites/escape-coffee, Haven Coffee + Kitchen https://www.awwwards.com/sites/haven-coffee-kitchen, Bernice Bakery https://www.awwwards.com/sites/bernice-bakery, Union Boulangerie https://unionboulangerie.com/.
- Tipografía: display con carácter (serif de contraste cálida, grotesca condensada o una de rótulo) para el nombre y los títulos; texto de 16 px o más. Nunca Inter, Roboto, Arial ni system-ui como fuente principal.
- Color: hasta 4 colores, un acento dominante que sale del lugar (madera, cerámica, toldo, fachada), no del «marrón café» del rubro.
- Espacio: más aire del que parece natural, una sola escala de espaciado, 3 niveles de jerarquía como máximo por sección.

## Antipatrones
- Lo que hace todo el rubro: granos de café, taza vista desde arriba o latte art como portada, marrón y crema genéricos, «el mejor café de la ciudad».
- El círculo como motivo único ya lo usa la plantilla interna `cafeteria`: no repetirlo.
- Carta con precios, reseñas, estrellas, años o premios que no estén en el lead. La carta de ejemplo se rotula como ejemplo.
- Fotos de banco o generadas presentadas como del local; fotos de reseñas de clientes; locales o marcas ajenas en la imagen.
- Formulario de contacto: el contacto es WhatsApp, llamada y mapa.
- Exceso de movimiento (ver «Biblioteca de motion»): es lo primero que delata una demo armada a las apuradas.

## Biblioteca de motion
Componentes gratis de motionprompts.dev, escritos para GSAP y **traducidos a CSS** (sin dependencias nuevas). Se toma la estructura, el tiempo y la curva del prompt; no se instala GSAP ni Lenis. Máximo 3 tipos de animación por página; los estados de hover y foco no cuentan como tipo. Con `prefers-reduced-motion: reduce` todo queda en su estado final.

| Uso | Origen | Traducción aprobada |
|---|---|---|
| Entrada del hero (obligatoria) | Norrwood Landing Page Reveal https://motionprompts.dev/component/lp-reveal-anim/ | En el elemento con `data-reveal="hero"`: el nombre sube por línea desde una máscara (`overflow: hidden`, `translateY(100%)` a 0) y la foto principal se abre desde el centro (`clip-path: inset(50%)` a `inset(0)`). `@keyframes` al cargar, 700 a 900 ms, `cubic-bezier(0.22, 1, 0.36, 1)`, escalonado de 80 ms. Una vez, sin contador ni letra por letra. |
| Fotos al entrar | Image Reveal On Scroll https://motionprompts.dev/component/image-reveal-on-scroll/ | `clip-path` de una franja superior al rectángulo completo con `animation-timeline: view()` dentro de `@supports`; sin soporte, la foto se ve quieta. Sin cambio de fondo por foto ni contador. Solo fotos, nunca texto. |
| Transición entre secciones | Misma receta, rango de entrada | Título y primer bloque de cada sección: opacidad 0 a 1 y `translateY(16px)` a 0 con `animation-timeline: view()`, `animation-range: entry 10% entry 60%`. |
| Hover y foco (obligatorio, no cuenta como tipo) | Feature Section with hover effects, `docs/ui-prompts/componentes-animados.md` #6 | Botón: fondo al acento oscuro en 150 ms. Link: subrayado que crece (`background-size` 0 a 100 %) en 200 ms. Foto de la carta: `scale(1.03)` dentro de `overflow: hidden` en 300 ms. Foco: `outline` de 2 px del acento con 3 px de separación. |

Descartados para cafetería:
- Outline Text Filled by Media y Fanned Steps on an Arc: secuestran el scroll (Lenis y pin largo); el dueño la ve primero en el celular.
- Zoom-Out Mark Preloader: un contador antes de la carta es demora con datos móviles.
- Full Screen Slider (por rueda, pensado para escritorio) y Circular Image Gallery (esconde la carta detrás de un clic).
- Mosaic Flip Hover Effect: 108 cubos 3D, pesado para un celular común.
- Bucles de ambiente infinitos (titileo, niebla que se corre): como mucho uno, y cuenta como uno de los 3 tipos. El piloto `bruma-cafe-v2` llegó a 9 tipos de animación; no repetir.

## Tratamiento de fotos
Por defecto: fotos cálidas con velo suave. Se decide antes de maquetar y se anota en `DESIGN.md`, sección `## Fotografía`.
- Fotos del dueño buenas (nítidas, luz natural, 1200 px o más): recorte consistente por sección (4:5 en la carta, 3:2 en el lugar) y una sola corrección de color, levemente cálida.
- Fotos del dueño mediocres (oscuras, luces mezcladas, chicas): velo cálido uniforme (color de fondo al 15 a 25 % con `mix-blend-mode: multiply`) o duotono tinta y crema para unificarlas; nunca agrandarlas más que su tamaño.
- Sin fotos útiles: banco curado de tono cálido (Pexels o Unsplash con licencia, `scripts/stock.mjs`), `imagery: "stock"` y aviso de ilustrativas; o generadas con `imagery: "generated"`.
- Texto sobre foto: contraste AA medido sobre la parte más clara de la foto con el velo puesto.

## Histórico: plantilla interna `cafeteria`
Ejemplo interno (`src/components/demo/cafeteria-template.tsx` + `cafeteria-live.tsx`), no se asigna a demos nuevas. Dirección dibujada con `design-taste-frontend` (`draw.mjs --sector restaurant --direction one-motif`).

### Referencias
- `docs/taste/research-landings.md`, `docs/DESIGN_REFERENCES.md`, `docs/DEMO_ANTIPATRONES.md` y la skill `design-taste-frontend` (SKILL, tells, copy). Dirección dibujada: *One motif*, tipografía Jost, paleta menta y rosa con verde profundo solo en botones.
- Idea: "En esta página, la taza vista desde arriba se vuelve el círculo que manda en todo". Competidor probado: una cafetería genérica no tiene un círculo que también sea botón, máscara de foto, viñeta de la carta, reloj y cupón.
- Cosa viva: reloj de 24 h con las franjas de apertura reales y "Abierto ahora / Cerrado, abre mañana a las…" calculado en hora de Argentina desde `content.hours`. Si el horario no se puede leer, no se muestra.

### Decisiones
- Un solo motivo: el círculo. Hero (círculo menta de 104 svh recortado con la foto cenital dentro), máscara de todas las fotos, botones totalmente redondos, viñeta de cada ítem, marco de la galería, anillo del reloj, muescas del cupón.
- Jost 700 en mayúsculas para titulares, Jost 400/500 para texto; cinco pasos de tamaño; mínimo 13 px.
- Sin eyebrows, mono, numeración, líneas finas, degradés ni sombras. Separación por espacio y campos de color plano.
- Galería: un marco que cambia (fundido de 600 ms, 3 s por foto, toque avanza, se detiene con `prefers-reduced-motion`).
- Carta: dos columnas, viñeta circular con foto, hover atenúa el resto. Panel verde inset con video circular. Cupón rosa con perforación. Pie con el nombre construido en bloques.
- Horario en texto libre ("Martes a viernes: 7:30 a 19:30") interpretado por `src/lib/demos/hours.ts` (con tests).

### Imágenes
- Fotos CC0 de Wikimedia Commons descargadas con `assets.mjs` a `public/demo-assets/cafe/` (créditos en `credits.json` y en el pie de la demo): Espresso Coffee 01 (Jubair1985), Latte art 4 y 3 (Kim Sanso), Coffee Cup on Modern Table (Genaro35), Croissants au beurre (Herry Wibisono). Video "A cup of Kenyan Coffee" (Queen Asali, CC BY-SA 4.0, sin modificar) con póster.
- Descartadas por mostrar marcas o locales ajenos: croissant con mermelada y el interior de otro café.
- Siempre rotuladas como referencia: no son fotos del local. Fotos propias solo si el local las manda.

### Límites
- La carta es de ejemplo del rubro (4 ítems genéricos) y se aclara en la página; el local confirma antes de publicar. No hay precios, reseñas ni testimonios.
- Sin formulario: el contacto es WhatsApp, llamada y mapa.
- El estado "abierto ahora" depende de un horario bien escrito; no cubre feriados.
- Verificada en Chromium 1200 y 390 px; no en Safari ni Firefox. Falta correr `inspect.mjs`.
