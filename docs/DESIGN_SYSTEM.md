# Sistema de diseño

## Dashboard
Documento completo: `src/app/DESIGN.md` (dirección "Vidriera de barrio", tokens, tipografía, componentes y reglas). Tokens normativos en `src/app/globals.css` bajo `--color-*`; no se reutilizan los nombres de variables de las demos. Contexto de producto en `src/app/PRODUCT.md`; proceso del rediseño en `docs/panel/PROCESO.md`.

Reglas que no se negocian:
- Sin colores, tamaños ni sombras sueltos fuera de los tokens. Plano: sin box-shadow, blur ni degradés; lo que destaca cambia el borde o el tono.
- Amarillo vinilo (`action`) solo para la firma (aprobar, publicar, mandar lo aprobado) y la vidriera publicada. Nunca dos botones amarillos en una vista.
- Una sola próxima acción por pantalla y por estado (`src/lib/ui/next-action.ts`); los estados son chips pálidos de `src/lib/ui/status-tone.ts`.
- Archivo angosta (eje de ancho) solo para nombres de negocio, marca y cifras grandes; cifras tabulares en todo el panel.
- Tablas sin caja con scroll propio: scrollea la página y el encabezado queda fijo debajo del toldo desde 1024 px. En celular, lista.
- Español rioplatense y un mismo nombre para cada cosa en todas las pantallas.
- Contraste AA, 44 px de área táctil en celular, contorno de foco de 2 px de tinta.
- Animaciones solo `transform`/`opacity`, <300 ms, apagadas con `prefers-reduced-motion`; nada ligado al scroll.

## Webs de demo
1. Analizar referencias elegidas. 2. Definir dirección visual propia por negocio (paleta, tipografía, grilla, imágenes). 3. Construir completo. 4. Capturar con Playwright (desktop + móvil), corregir y repetir hasta cumplir la lista.

Reglas negativas: no repetir siempre el mismo hero, no tarjetas con iconos en todas las secciones, no gradientes/animaciones por defecto, no testimonios inventados, no imágenes de relleno sin relación con el negocio.
Criterios: contraste AA, responsive, enlaces sin errores, rendimiento, coherencia visual.
