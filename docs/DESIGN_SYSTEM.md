# Sistema de diseño

## Dashboard
Tokens de `src/app/globals.css` y componentes shadcn/ui. Sin colores o tamaños sueltos fuera de los tokens. Animaciones solo `transform`/`opacity`, <300 ms, respetando `prefers-reduced-motion`.

## Webs de demo
1. Analizar referencias elegidas. 2. Definir dirección visual propia por negocio (paleta, tipografía, grilla, imágenes). 3. Construir completo. 4. Capturar con Playwright (desktop + móvil), corregir y repetir hasta cumplir la lista.

Reglas negativas: no repetir siempre el mismo hero, no tarjetas con iconos en todas las secciones, no gradientes/animaciones por defecto, no testimonios inventados, no imágenes de relleno sin relación con el negocio.
Criterios: contraste AA, responsive, enlaces sin errores, rendimiento, coherencia visual.
