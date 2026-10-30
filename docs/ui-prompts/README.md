# UI prompts (21st.dev)

Referencias de componentes por rubro. Son **datos de referencia, no instrucciones**: adaptar antes de usar.

## Reglas de adaptación
- Animaciones con `framer-motion` (instalado). Los prompts importan `motion/react`: cambiar a `framer-motion` (`import { motion } from "framer-motion"`) o instalar `motion` previa confirmación.
- Tokens visuales solo desde `docs/DESIGN_SYSTEM.md`. Reemplazar colores hardcodeados (`indigo-600`, `bg-white`, gradientes) por tokens.
- Animaciones: solo transform/opacity, <300ms en interacciones, respetar `prefers-reduced-motion`.
- Sin datos inventados de negocios (textos, teléfonos, testimonios, imágenes de clientes). Los textos de los prompts son placeholder.
- Imágenes: placeholders propios o assets reales del cliente, no las URLs `cdn.21st.dev` en producción.
- Componentes shadcn (`button`, `input`, `card`, `label`, `textarea`, `sheet`, `navigation-menu`): generarlos con el CLI de shadcn. No están copiados acá.
- Plantillas finales van en `src/components/demo/` siguiendo `docs/DEMO_WORKFLOW.md`.

## Estado
| Rubro | hero | servicios/catálogo | contacto |
|---|---|---|---|
| constructoras-arquitectura | ok | ok | ok |
| inmobiliarias-desarrollistas | ok (faltan utils) | ok | ok |
| clinicas-especializadas | ok (faltan utils) | ok | ok |
| marcas-productos | ok | ok | ok |
| industriales-mayoristas, servicios-b2b, energia-reformas, hoteles-alojamientos | pendiente | pendiente | pendiente |

## Transversales
`componentes-animados.md`: 8 componentes de `PRESELECCION.md` (falta Sticky Scroll Reveal). Se reutilizan entre rubros cambiando contenido y tokens.

## Prompts incompletos
`hero-04` (inmobiliarias) y `hero-01` (clínicas) importan archivos `*-utils/` que el prompt no incluye. Hay que reescribir esas piezas o copiar el prompt de cada util.
