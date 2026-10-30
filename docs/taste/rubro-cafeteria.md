# Rubro: cafetería

Plantilla `cafeteria` (`src/components/demo/cafeteria-template.tsx` + `cafeteria-live.tsx`). Dirección dibujada con `design-taste-frontend` (`draw.mjs --sector restaurant --direction one-motif`).

## Referencias
- `docs/taste/research-landings.md`, `docs/DESIGN_REFERENCES.md`, `docs/DEMO_ANTIPATRONES.md` y la skill `design-taste-frontend` (SKILL, tells, copy). Dirección dibujada: *One motif*, tipografía Jost, paleta menta y rosa con verde profundo solo en botones.
- Idea: "En esta página, la taza vista desde arriba se vuelve el círculo que manda en todo". Competidor probado: una cafetería genérica no tiene un círculo que también sea botón, máscara de foto, viñeta de la carta, reloj y cupón.
- Cosa viva: reloj de 24 h con las franjas de apertura reales y "Abierto ahora / Cerrado, abre mañana a las…" calculado en hora de Argentina desde `content.hours`. Si el horario no se puede leer, no se muestra.

## Decisiones
- Un solo motivo: el círculo. Hero (círculo menta de 104 svh recortado con la foto cenital dentro), máscara de todas las fotos, botones totalmente redondos, viñeta de cada ítem, marco de la galería, anillo del reloj, muescas del cupón.
- Jost 700 en mayúsculas para titulares, Jost 400/500 para texto; cinco pasos de tamaño; mínimo 13 px.
- Sin eyebrows, mono, numeración, líneas finas, degradés ni sombras. Separación por espacio y campos de color plano.
- Galería: un marco que cambia (fundido de 600 ms, 3 s por foto, toque avanza, se detiene con `prefers-reduced-motion`).
- Carta: dos columnas, viñeta circular con foto, hover atenúa el resto. Panel verde inset con video circular. Cupón rosa con perforación. Pie con el nombre construido en bloques.
- Horario en texto libre ("Martes a viernes: 7:30 a 19:30") interpretado por `src/lib/demos/hours.ts` (con tests).

## Imágenes
- Fotos CC0 de Wikimedia Commons descargadas con `assets.mjs` a `public/demo-assets/cafe/` (créditos en `credits.json` y en el pie de la demo): Espresso Coffee 01 (Jubair1985), Latte art 4 y 3 (Kim Sanso), Coffee Cup on Modern Table (Genaro35), Croissants au beurre (Herry Wibisono). Video "A cup of Kenyan Coffee" (Queen Asali, CC BY-SA 4.0, sin modificar) con póster.
- Descartadas por mostrar marcas o locales ajenos: croissant con mermelada y el interior de otro café.
- Siempre rotuladas como referencia: no son fotos del local. Fotos propias solo si el local las manda.

## Límites
- La carta es de ejemplo del rubro (4 ítems genéricos) y se aclara en la página; el local confirma antes de publicar. No hay precios, reseñas ni testimonios.
- Sin formulario: el contacto es WhatsApp, llamada y mapa.
- El estado "abierto ahora" depende de un horario bien escrito; no cubre feriados.
- Verificada en Chromium 1200 y 390 px; no en Safari ni Firefox. Falta correr `inspect.mjs`.
