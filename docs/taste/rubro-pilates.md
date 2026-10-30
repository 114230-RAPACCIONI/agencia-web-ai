# Rubro: estudio de pilates / bienestar

Plantilla `pilates` (`src/components/demo/pilates-template.tsx` + `pilates-live.tsx`). Dirección dibujada con `design-taste-frontend` (`draw.mjs --sector health --direction sentence-as-layout`).

## Referencias
- `docs/taste/research-landings.md`, `docs/DESIGN_REFERENCES.md`, `docs/DEMO_ANTIPATRONES.md` y la skill `design-taste-frontend` (SKILL, tells, copy). Dirección: *The sentence is the layout*, Imbue + Albert Sans, paleta escarcha y pizarra con un solo acento verde azulado en el botón.
- Idea: "En esta página, la respiración del pilates se vuelve la frase que manda: 'Mové el cuerpo con calma', con un video en bucle donde iría una palabra". Competidor probado: otro estudio con hero de foto + tres tarjetas no tiene la frase como composición ni el compás de respiración.
- Cosa viva: botón "Respirá un momento" con compás de 4 s adentro y 4 s afuera (círculo que se infla y se desinfla, texto Inhalá/Exhalá). Respeta `prefers-reduced-motion` (solo cambia el texto).

## Decisiones
- Frase de 5 palabras en dos líneas a 11,5 vw, con un marco redondeado del alto de la línea que contiene un bucle de video (único elemento en movimiento del hero).
- Un solo radio (cápsula para botones y marco, 2rem para fotos y paneles), tono sobre tono para separar, sin líneas, sin sombras, sin degradés, sin numeración, sin mono.
- Secciones como "frase a la izquierda y evidencia a la derecha": estudio (frase + foto), lista de clases en filas de tono (hover atenúa las demás), galería con tres fotos escalonadas bajo el titular, contacto en panel de campo y cierre con el nombre recortado.
- El titular de "Pilates en <calle>" sale de la dirección real; nada se inventa sobre horarios o precios.

## Imágenes
- Wikimedia Commons con `assets.mjs`, en `public/demo-assets/pilates/`: Pilates reformer (Maddi Bazzocco, CC0), Pilates reformer2 (Aeveraal, CC BY 4.0), Pilates 9956559243 y 9956372676 (Red CreaDeporte, CC BY 2.0). Video "Pilates hundred" de Minus Life (CC BY 3.0) recortado a 9 s sin audio, con el recorte que deja fuera marca y rótulos (`loop.mp4` + póster).
- Descartadas: silla Wunda (marca Stott visible), video de yoga grupal, otras tomas con personas reconocibles.
- Siempre rotuladas como referencia del rubro; fotos propias solo si el estudio las manda.

## Límites
- Sin horarios publicados: la sección no muestra "abierto ahora". Sin precios, reseñas ni testimonios.
- Lista de clases de ejemplo (4 ítems genéricos), aclarada en la página; el estudio confirma antes de publicar.
- Falta la cuenta de Instagram como acción (el contenido del demo no tiene ese campo).
- Verificada en Chromium 1200 y 390 px; no en Safari ni Firefox. Falta correr `inspect.mjs`.
