# Product

<!-- impeccable:product-schema 1 -->

Alcance: el panel de administración (`src/app/(auth)`, `src/app/(dashboard)`). Las demos públicas (`/d/[token]`, `src/components/demo/**`) tienen su propio `PRODUCT.md` por página y no se rigen por este archivo.

## Platform

web

## Users

- **Único usuario: Tomás E. Rapaccioni Mancini (Tomi)**, dueño de TRM Estudio, Software Engineer de backend y desarrollo asistido por IA. Es el único admin y lo va a seguir siendo: sin roles, equipo ni asignaciones (confirmado).
- **Situación**: una sesión larga por día, en escritorio (confirmado). En esa sesión revisa y aprueba lo que dejó preparado el piloto automático (demos y mensajes), envía lo aprobado por WhatsApp a mano, registra respuestas, crea demos para prospectos nuevos y mira el embudo. El celular es secundario: todo tiene que funcionar ahí, sin la misma densidad.
- **Trabajo**: decidir y destrabar el próximo paso de cada prospecto, sin que salga nada que él no haya aprobado.

## Product Purpose

Plataforma interna para encontrar negocios locales que no tienen web o tienen una vieja, diseñarles una demo a medida, ofrecérsela por WhatsApp o email con aprobación humana y llevar la conversación hasta la propuesta y el proyecto. Éxito: más prospectos avanzan de etapa por sesión, con menos tiempo por decisión y sin errores de envío. Meta comercial documentada (supuesto, no medido): 2 ventas por día; en el piloto la meta es medir (`docs/PLAN_CAPTACION.md`).

## Positioning

Cada negocio recibe una página diseñada desde cero solo para él; ninguna sale de una plantilla ni se repite con otros colores (`docs/DEMO_A_MEDIDA.md`, verificado por tests). Nada comercial sale sin una aprobación registrada que la base de datos vuelve a verificar con el hash exacto del contenido.

## Operating Context

- **Flujo del prospecto**: encontrado (OSM, Overture, CSV o a mano) → puntuado (score 0-100) → demo a medida (pendiente de diseño → diseñada en una sesión de Droid o Claude Code con el "resumen para diseñar" → asignada) → contenido revisado → aprobación → publicada (link de 14 días, se muestra una sola vez) → mensaje redactado → aprobado → enviado (se abre WhatsApp o el mail con el texto listo) → demo abierta → respuesta → reunión → propuesta → condiciones aprobadas → proyecto en curso (Ganado).
- **Piloto automático** (cron): busca, deduplica, puntúa y deja demos y mensajes en `/aprobaciones`; programa hasta 2 seguimientos. No envía ni gasta IA en la cola de diseño.
- **Volumen**: piloto de unos 50 contactos por día; techo manual de WhatsApp de 60 a 100 por día. Aprobaciones en tandas de hasta 50. Listados limitados a 100 filas.
- **Estados**: prospecto (9), demo (6), mensaje (borrador, pendiente, aprobado, enviado), proyecto (5), aprobación (pendiente, aprobada, vencida, consumida).
- **Fuera de la app**: el diseño de cada demo (sesión de código), el envío real por WhatsApp o mail, la propuesta comercial y el cobro.

## Capabilities and Constraints

- Next.js App Router (versión nueva, ver `AGENTS.md`), TypeScript strict, Tailwind 4, shadcn/ui sobre Base UI, Supabase con RLS, Claude API solo en servidor, Vercel. Vitest y Playwright.
- No se instalan dependencias sin confirmar. Gráficos en SVG propio (decidido para el rediseño).
- Las acciones de servidor, la base y la lógica de aprobación no cambian por diseño. Toda mutación sigue siendo una Server Action con `requireAdmin()`.
- Textos de interfaz en español rioplatense. Los avisos de seguridad y aprobación existentes ("no se vuelve a mostrar", "si cambia, la aprobación deja de valer", "muestra chica") son parte del producto y se conservan.
- Costo de IA con tope mensual (USD 20 por defecto, en `app_settings`).
- "Conversaciones" (`/conversaciones`, Etapa 9 del rediseño): bandeja de hilos por prospecto con registro de respuesta. Lo que se manda por fuera del panel no queda registrado.
- Modo oscuro: hay tokens, sin selector; fuera del alcance del rediseño.

## Brand Commitments

- **Nombre: TRM Estudio** (iniciales de Tomás Rapaccioni Mancini), elegido el 2026-11-25. Reemplaza al nombre de trabajo "Agencia Web AI" en el panel. No hay logo ni identidad previa.
- Pendiente, no verificado: disponibilidad del nombre como dominio o marca registrada. Los mensajes a prospectos firman con `OUTREACH_SENDER` y no cambian con el rediseño.

## Evidence on Hand

- Datos reales en Supabase (prospectos, demos, mensajes, proyectos, embudo); en local, `supabase/seed.sql` (admin `admin@local.test` y 3 leads ficticios).
- Demos a medida en `src/components/demo/custom/`: ninguna registrada (los pilotos ficticios se borraron el 2026-11-26).
- Investigación del rediseño: `docs/panel/REFERENCIAS.md`.
- **Ausencias que no se inventan**: no hay clientes vendidos, testimonios, tasas de conversión medidas ni logo. Las cifras de `docs/OFERTA.md` y `docs/PLAN_CAPTACION.md` son hipótesis.

## Product Principles

1. **La próxima acción primero**: cada pantalla y cada estado dicen qué hay que decidir ahora y lo dejan a un clic; lo demás es contexto.
2. **Nada sale sin firma**: aprobar, publicar y enviar se ven distintos de guardar o editar, y el panel nunca sugiere que algo salió cuando no salió.
3. **Rendir en una sesión larga**: densidad y lectura rápida por sobre decoración; ver muchas filas, decidir en tandas, no perder la lista al entrar a un detalle.
4. **Datos honestos**: números chicos a su tamaño real, el cero se muestra, lo estimado se marca como estimado, nada inventado.
5. **Un producto, no un kit**: el panel tiene que ser reconociblemente de TRM Estudio y de su oficio (demos a medida para negocios locales), no un dashboard genérico.

## Accessibility & Inclusion

Contraste AA (4.5:1 en texto), foco visible, áreas táctiles de 44 px o más en celular, `prefers-reduced-motion` respetado, HTML semántico (un solo `h1` por pantalla, formularios con etiqueta). Sin necesidades específicas adicionales confirmadas.
