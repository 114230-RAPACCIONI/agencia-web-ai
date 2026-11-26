# Registro de demos y estilos

> **Desde la Etapa A (2026-11-25) las demos nuevas son a medida**: una página propia por negocio, diseñada desde cero. El flujo está en `docs/DEMO_A_MEDIDA.md` y el registro vivo es `src/components/demo/custom/` (firmas en cada `meta.ts`, test de parecido en `tests/unit/custom-pages.test.tsx`). Las plantillas y el motor generativo de abajo quedan como **ejemplos internos** y para mostrar demos viejas: no se asignan a demos nuevas.

## Páginas a medida
| Clave | Negocio | Rubro y ciudad | Titular / cuerpo | Portada | Motivo | Imágenes |
|---|---|---|---|---|---|---|
| — | Ninguna todavía | | | | | |

Fuente de verdad de qué plantilla usa cada rubro y qué firma visual tiene (histórico). Lo hace cumplir `tests/unit/demo-registry.test.ts`.

## Regla de oro
Cada rubro tiene su propia plantilla con firma propia. Nunca se reusa la plantilla de otro rubro "porque ya existe", y nunca se arma una demo sin pasar por este registro. Dos plantillas no pueden compartir tipografía de titulares ni paleta base.

**Qué significa "reusar" (aclarado por el admin el 2026-10-30):** el error es entregar la misma página con otra paleta, ya sea a dos negocios del mismo rubro o a dos rubros distintos. Cambiar solo colores no es una demo nueva: estructura, composición del hero, ritmo de secciones y motivo visual tienen que cambiar. Un rubro sin plantilla **no se bloquea ni espera a que alguien diseñe una**: la demo pasa por el **motor generativo** (lane `generated`). El proyecto produce solo una dirección de arte (`demos.design_spec`, esquema en `src/lib/demos/design-spec.ts`) y el motor la renderiza con capítulos que reaccionan al scroll. El spec es un JSON cerrado (colores hex con contraste validado, listas fijas de tipografía, portada, motivo y comportamiento de scroll); nunca lleva texto ni código. El texto sale de `DemoContent` y solo usa datos reales del lead. Rubros libres ("tecnología", "panadería", etc.) son válidos.

**Estado de implementación:** fase 1 hecha (esquema, columna, validación, aprobación que cubre el spec). Fase 2 hecha: render del motor (`src/components/demo/generated/`, usado por `DemoRenderer` en `/d/[token]` y en la vista previa del panel; framer-motion, sin dependencias nuevas; omite capítulos sin datos del lead). Falta aplicar la migración `20261103100200` en Supabase para que la página pública reciba el spec. El director de arte con IA y el control de repetición son las fases 3 y 4: hasta entonces ninguna demo tiene `design_spec` sin cargarlo a mano. La demo `custom` sigue sin poder pedir aprobación.

**Las plantillas hechas a mano de la tabla se mantienen** para sus rubros. Las demos generadas no entran en la tabla: se registran por su spec en la base.

## Antes de pensar una demo
1. **Rubro**: buscarlo en la tabla de abajo.
   - Existe → usar esa plantilla y variar (ver *Variación dentro del rubro*).
   - No existe → lane `generated` (motor). Prohibido tomar la plantilla de otro rubro. Una plantilla manual nueva solo se agrega si el rubro se repite lo suficiente para justificarla.
2. **Firma nueva**: elegir tipografía de titular, paleta, composición del hero, patrón de sección y motivo animado que **no estén** en ninguna fila. Referencias: `docs/taste/`, `docs/ui-prompts/`, `docs/DESIGN_REFERENCES.md`.
3. **Candidato**: un negocio real que no esté ya en la base (`leads.osm_id` es único) ni en la columna "Candidatos usados".
4. **Contenido**: solo datos reales del lead. Lo que falta se reserva como espacio ("Tu foto acá"), no se inventa.
5. Seguir `docs/DEMO_WORKFLOW.md`, verificar en 1200 y 390 px, y **registrar la fila acá** en el mismo cambio.

## Variación dentro del rubro
Dos clientes del mismo rubro no pueden verse iguales. Cada plantilla expone ejes de variación; al armar una demo se cambia al menos uno y se anota:
- Color de acento o paleta alterna (`accentFor`, `salonPaletteFor`).
- Variante de hero (titular partido, centrado, con motivo a la derecha).
- Motivo animado propio del negocio (no el mismo que el último cliente del rubro).

Hoy solo barbería y peluquería tienen acento rotativo. **Pendiente**: ejes equivalentes en las demás plantillas antes del segundo cliente de cada rubro.

## Plantillas
| Rubro | id | Archivo | Titular | Cuerpo | Paleta | Composición | Motivo animado | Candidatos usados |
|---|---|---|---|---|---|---|---|---|
| Barbería | `barberia` | `barberia-template.tsx` | Anton | Instrument Serif | Negro y hueso + 5 acentos | Titular gigante, cinta, sello giratorio | Poste de barbería, sello, cinta | Tower's Barbería (prueba, borrada) |
| Peluquería | `peluqueria` | `peluqueria-template.tsx` | Instrument Serif | Instrument Serif | Salvia y rosa, arcos | Arcos y cápsulas, hebras de pelo | Hebras, sello, cinta inclinada | Hugo Páez Estilos (prueba, borrada) |
| Taller mecánico | `taller` | `taller-template.tsx` | Big Shoulders Display | JetBrains Mono | Grafito + acento | Tacómetro, franja de peligro, plano técnico | Aguja del tacómetro | Taller Maragliano (prueba, borrada) |
| Constructora y arquitectura | `constructora` | `constructora-template.tsx` | Bricolage Grotesque | JetBrains Mono | Hormigón #dedad1 y naranja señal | Cuadrícula de plano, alzado en trazo, servicios en filas | Alzado que se dibuja | AV Constructora |
| Inmobiliaria | `inmobiliaria` | `inmobiliaria-template.tsx` | Fraunces | DM Sans | Crema, verde bosque, latón | Arco con casa, buscador en píldora, acordeón de servicios | Casa que se dibuja, arco flotante | Mauricio Rozas |
| Clínica especializada | `clinica` | `clinica-template.tsx` | Newsreader | Manrope | Blanco hielo, verde azulado, coral | Bento de áreas de atención, tarjeta de turno | Pulso y anillos | Centro de Ortopedia y Traumatología |
| Hotel | `hotel` | `hotel-template.tsx` | Cormorant Garamond | Jost | Noche, champagne, marfil | Cielo nocturno a pantalla completa, habitaciones en arco | Ken Burns y estrellas | Hotel Mayoral |
| Industria y mayorista | `industrial` | `industrial-template.tsx` | Archivo expandido | Archivo | Carbón, madera, naranja | Sticky de servicios, veta de madera | Anillos de tronco | Maderas Echeverría |
| Servicios para empresas | `b2b` | `b2b-template.tsx` | Syne | DM Sans | Negro violeta, degradé neón | Escenario con haces y ecualizador | Ecualizador, haces de luz | Nuñes Promociones |
| Energía y reformas | `electrica` | `electrica-template.tsx` | Space Grotesk | Space Grotesk | Negro y amarillo voltio | Lámpara con filamento, línea de circuito | Filamento que titila | Crear Soluciones Eléctricas |
| Marca de productos | `marca` | `marca-template.tsx` | DM Serif Display | DM Sans | Crema, tomate, manteca, lila, menta | Formas de producto, sello, cinta | Formas flotantes, sello | M&M Fibroarte |
| Cafetería | `cafeteria` | `cafeteria-template.tsx` | Jost | Jost | Menta, rosa, verde profundo sobre blanco | Un círculo gigante recortado, marco que cambia, carta con viñetas circulares, cupón | Foto flotante, reloj de apertura en vivo, video circular | Dreams Café |
| Estudio de pilates | `pilates` | `pilates-template.tsx` | Imbue | Albert Sans | Escarcha, pizarra, un acento verde azulado | Frase como composición con video en el medio, filas de tono, fotos escalonadas | Compás de respiración, bucle de video | Motiva Studio Pilates |

Miniatura de cada plantilla para las vidrieras del panel: `public/demo-assets/templates/<id>/thumb.jpg`, capturada de `/dev/plantilla/<id>` (solo en desarrollo, con el contenido de partida del rubro) igual que las páginas a medida (ver `docs/DEMO_A_MEDIDA.md`, Verificar). Si se cambia el arranque de una plantilla, se vuelve a capturar.

## Rubros pendientes
Los 14 rubros de la lista del admin **no están en el repo**: pegarla acá. Hay prompts de referencia para: constructoras, inmobiliarias, clínicas, marcas (listos) y industriales, B2B, energía y hoteles (pendientes en `docs/ui-prompts/README.md`).

## Qué verifica el test
- Toda plantilla nueva (fuera de la deuda histórica) tiene `docs/taste/rubro-<id>.md` con `## Referencias`, `## Decisiones`, `## Imágenes` y `## Límites`.
- Toda plantilla de `TEMPLATES` tiene una fila acá, y viceversa.
- Cada plantilla se renderiza con contenido completo y vacío sin romper.
- Ningún par de plantillas comparte tipografía de titular.
- Cada plantilla tiene su miniatura de 640 × 400 y menos de 120 KB (`tests/unit/ui-thumbs.test.ts`).
- Los textos de cada plantilla no contienen datos de negocios inventados (precios, reseñas, años).
