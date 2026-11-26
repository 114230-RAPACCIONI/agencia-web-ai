# Rubro: <nombre>

Copiar como `docs/taste/rubro-<id>.md`, con `<id>` igual al de `OSM_CATEGORIES` en `src/lib/leads/osm.ts` (o el rubro sin tildes con guiones). Las cuatro secciones de título fijo se copian al resumen de diseño de cada demo del rubro (`src/lib/demos/rubro-notes.ts`), con un tope de 2600 caracteres cada una: títulos tal cual, contenido breve. Ejemplo completo: `docs/taste/rubro-cafeteria.md`.

## Patrones recomendados
- Acción del visitante del rubro y qué va en la primera pantalla (un solo botón principal).
- Orden de secciones que funciona.
- Referencias curadas con URL y el elemento puntual que se adapta (portada, tipografía display, patrón de galería, tratamiento de fotos): al menos 2 de Curated Design (https://curated.design/sections/) o Rebrand Gallery (https://www.rebrand.gallery/, solo identidad).
- Tipografía display con carácter (nunca Inter, Roboto, Arial ni system-ui como principal), paleta de hasta 4 colores con un acento dominante, espacio y jerarquía.

## Antipatrones
- Lo que hace todo el rubro (la página que esta no puede ser).
- Datos que el rubro tienta a inventar (precios, reseñas, años, premios).
- Antipatrones de imagen y de movimiento propios del rubro.

## Biblioteca de motion
Máximo 3 tipos de animación por página (hover y foco no cuentan) y todo apagado con `prefers-reduced-motion`. Cada fila: uso, componente de origen (motionprompts.dev gratis u otro de `docs/ui-prompts/`) con URL y traducción aprobada a CSS o framer-motion. Obligatorias: entrada del hero (`data-reveal="hero"`), hover y foco en todo lo clickeable, transición entre secciones. Cerrar con los componentes descartados y por qué.

| Uso | Origen | Traducción aprobada |
|---|---|---|
| Entrada del hero | | |
| Transición entre secciones | | |
| Hover y foco | | |

## Tratamiento de fotos
- Decisión por defecto del rubro.
- Fotos del dueño buenas: recorte y corrección.
- Fotos del dueño mediocres: tratamiento (velo, duotono, recorte consistente).
- Sin fotos: banco curado del rubro (`scripts/stock.mjs`) o generadas, con aviso.
