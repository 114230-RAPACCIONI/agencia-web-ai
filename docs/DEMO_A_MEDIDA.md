# Demos a medida: una página por negocio

Desde la Etapa A, toda demo nueva es una página diseñada desde cero para ese negocio. Nadie más la recibe: ni otro negocio del mismo rubro con otros colores, ni uno de otro rubro. Las 13 plantillas (`src/components/demo/*-template.tsx`) y el motor generativo (`src/components/demo/generated/`) quedan como **ejemplos internos** y para mostrar demos viejas; no se asignan a demos nuevas.

## Cómo llega una demo a diseñarse
1. El panel (o el piloto automático) crea la demo en borrador, lane `custom`, **pendiente de diseño**. El piloto automático no gasta IA: solo deja la cola armada.
2. En `/demos/[id]` (y en Hoy) aparece el **resumen para diseñar**: datos cargados del lead, señales verificadas de su web, la idea visual (campo opcional que escribe el admin; entra al texto copiado y no se guarda), política de fotos, las notas del rubro de `docs/taste/rubro-<id>.md` (patrones, antipatrones, biblioteca de motion y tratamiento de fotos), clave sugerida, las páginas que ya existen y el recordatorio de nivel (agencia, 90 minutos). Se copia y se pega en una sesión de Droid o Claude Code.
3. La sesión diseña la página siguiendo este documento, la registra en el código y la verifica.
4. Con el código desplegado, en `/demos/[id]` se elige la página (solo aparecen las registradas para ese negocio y que no tiene otra demo), se revisa el contenido y se pide la aprobación. La aprobación cubre el contenido **y** la clave de la página.

En producción el resumen se copia del panel de producción, la página se diseña en local y se despliega antes de asignarla.

## Insumos que se leen antes de diseñar
1. El resumen del lead. Es lo único que se puede afirmar del negocio.
2. `docs/taste/rubro-<id>.md` del rubro. Si no existe, se crea primero desde `docs/taste/_plantilla-rubro.md`.
3. `docs/DEMO_ANTIPATRONES.md`: lo que delata una demo hecha con IA.
4. `docs/taste/research-landings.md` y `docs/DESIGN_REFERENCES.md`.
5. Las firmas de las páginas existentes (`src/components/demo/custom/*/meta.ts`): la nueva no puede repetir su combinación.

## Proceso de diseño (obligatorio)
Lo define la skill `demo-a-medida` (`.claude/skills/demo-a-medida/SKILL.md`). Meta durante el piloto: 90 minutos por demo, medidos en `PROCESO.md` (`## Tiempo`). El proceso estético es obligatorio y va en este orden:
1. **Referencias curadas**: al menos 5, y al menos 2 son secciones puntuales de Curated Design, Rebrand Gallery o del archivo del rubro en `docs/taste/`. Cada una anota el elemento que se adapta, no el sitio entero.
2. **Una sola idea visual** en una frase (`## Idea visual`): lo que no la sirve no entra.
3. **Nivel estético explícito** (`## Nivel estético`): display con carácter (nunca Inter, Roboto, Arial ni system-ui), espacio generoso con una sola escala, 3 niveles de jerarquía por sección, hasta 4 colores con un acento dominante.
4. **Motion de biblioteca** (`## Motion`): de la biblioteca del rubro o de componentes gratis de motionprompts.dev traducidos a CSS o framer-motion, sin dependencias nuevas. Mínimo: entrada del hero, hover y foco en todo lo clickeable, transición entre secciones. Máximo: 3 tipos de animación.
5. **Fotografía como decisión** (`DESIGN.md`, `## Fotografía`): se evalúan antes de maquetar; si son mediocres, tratamiento o banco curado como plan por defecto.
6. **Pulido final de agencia** (`### pulido-final`, unos 20 minutos): contraste AA sobre imagen, hover y foco, escala única, ninguna fuente por defecto visible y la página leída primero a 390 px.

Después siguen UI UX Pro Max, `PRODUCT.md` de impeccable, dirección y maquetas (imagen primero), `impeccable build-phase`, una pasada de cada comando de impeccable anotada en `PROCESO.md`, `detect`, un revisor nuevo y el `DESIGN.md` del documentador. El test de páginas falla si falta alguno de esos registros (ver «Construir»).

## Dirección
El nivel de referencia son las landings de ProfitizeBuild (Blip, Capiá, Tona, Nook) y las mejores webs del rubro que se investiguen para cada página:
- Una imagen fuerte y propia del negocio, con realismo de objeto o foto real (Tomi rechaza lo que se ve "generado por IA").
- La dirección sale del mundo del negocio, no de la página típica del rubro ni de otra página nuestra: ni el nombre gigante ni ningún otro recurso es fijo.
- Pocos elementos y un solo botón principal, con la acción del rubro en la primera pantalla.
- Movimiento de biblioteca, hasta 3 tipos por página y nada que secuestre el scroll, con `prefers-reduced-motion`.
- Calificaciones, precios, años, premios o reseñas nunca se inventan para un negocio real.

## Fotos
1. **Primero las del negocio**: las que subió el dueño a su perfil de Google, su web o su Instagram. El admin las descarga en `public/demo-assets/custom/<clave>/`. Nunca fotos que subieron clientes en reseñas. Se evalúan antes de maquetar: si son mediocres, el diseño las trata (recorte consistente, velo, duotono) según el archivo del rubro.
2. **Si no hay**, imágenes generadas en la sesión (o de banco con licencia). La firma va con `imagery: "generated"` o `"stock"` y la página muestra `IllustrativeNote` (lo verifica el test).
3. Cada carpeta de imágenes lleva un `ORIGEN.md`: de dónde salió cada archivo y con qué permiso o licencia.
4. Las imágenes van livianas (JPEG ~80 %, 1200 a 1600 px del lado mayor).

## Construir
Carpeta `src/components/demo/custom/<clave>/` (clave `nombre-v1`, sugerida en el resumen):
- `meta.ts`: negocio (tal cual el nombre del lead), rubro, ciudad y firma (`PageSignature` en `src/lib/demos/signature.ts`): tipografías, paleta, tipo de portada, frase de la portada, motivo, orden de secciones y origen de las imágenes.
- `landing.tsx`: el componente, que recibe `content: DemoContent`. Todo dato del negocio sale de `content`; el texto fijo de la página no afirma nada sobre el negocio. Sección sin dato, sección que no se muestra.
- `landing.css`: estilos de la página con todas las clases prefijadas (`lumbre-…`). **No usar CSS Modules**: la regla Turbopack `*.css` de `next.config.ts` los rompe y la página sale sin estilos.
- Fuentes de `src/components/demo/kit/fonts.ts` (autoalojadas). Una fuente nueva se agrega ahí como archivo local.
- Un solo `h1`, botones de 44 px o más, contraste 4.5:1, animaciones con `@supports (animation-timeline: …)` y apagadas con `prefers-reduced-motion`.
- La entrada del hero va en `landing.css` sobre un elemento del hero con `data-reveal="hero"` (regla con `animation` y otra que la apaga dentro de `@media (prefers-reduced-motion: reduce)`). Cada `a` y `button` tiene regla `:hover` y `:focus-visible` que lo alcance, por su clase o por una regla general de la página.

Registrar en `src/components/demo/custom/metas.ts` y en `registry.tsx`. `npm test` (`tests/unit/custom-pages.test.tsx` y `demo-signature.test.ts`) verifica:
- que cada página registrada tenga componente y viceversa;
- que la firma esté completa;
- que dos páginas no se parezcan: puntaje de parecido como máximo 3, y como máximo 2 contra una página vendida;
- que se renderice con contenido completo y vacío, con un solo `h1` y el aviso de imágenes cuando corresponde;
- que el proceso quede registrado: `PRODUCT.md`; `REFERENCIAS.md` con 5 URLs, 2 de galerías curadas o del archivo del rubro, `## Pro Max` y `## Lo que hace todo el rubro`; `PROCESO.md` con `## Tiempo`, `## Idea visual`, `## Nivel estético`, `## Motion`, cada pasada y `### pulido-final`; `DESIGN.md` con `## Fotografía`;
- que ninguna fuente por defecto sea la principal, que exista la entrada del hero y que cada link y botón tenga hover y foco (`src/lib/demos/page-checks.ts`).

## Verificar
- En el panel: asignar la página a la demo, revisar el contenido, pedir y dar la aprobación, publicar, subir el sitio (`npm run demos:subir -- --local` y `npm run demos:ver` en local) y abrir el link.
- Capturas en 1200 y 390 px de cada sección (agent-browser o Playwright). Sin captura no está terminada.
- Miniatura para el panel: con `npm run dev`, abrir `/dev/pagina/<clave>` (muestra la página con el contenido de su demo) a 1440 × 900, ocultar el indicador de Next y capturar la primera pantalla. Se guarda como `public/demo-assets/custom/<clave>/thumb.jpg` en 640 × 400, JPEG de menos de 120 KB (`sips -s format jpeg -s formatOptions 68 -z 400 640 captura.png --out thumb.jpg`). Las vidrieras del panel la muestran; `tests/unit/ui-thumbs.test.ts` falla si falta o no tiene esa medida. Va antes de congelar, porque entra en el hash.
- `npm run lint`, `typecheck`, `test`, `build`.

## Congelar y versiones
- Antes de publicar en producción: `node scripts/lock-page.mjs <clave>`. Guarda en `src/components/demo/custom/locks.json` el hash del código y las imágenes de la página. Desde ahí el test falla si alguien la edita.
- Cambiar una página congelada se hace con otra clave (`nombre-v2`), que se asigna y se aprueba de nuevo. La base no deja cambiar la página de una demo publicada.
- Cuando el negocio compra: `sold: "AAAA-MM-DD"` en su `meta.ts`. Las páginas nuevas tienen que alejarse más de una vendida.

## Pilotos
No hay páginas registradas. Los dos pilotos ficticios de Villa General Belgrano (`bruma-cafe-v2`, mapa de senderos con niebla, y `lumbre-cafe-v2`, reloj cucú tallado) se borraron el 2026-11-26 al cambiar el proceso estético: no cumplían las reglas nuevas (bruma llegaba a 9 tipos de animación; lumbre tenía hover solo en el botón principal; ninguno citaba galerías curadas). Hay una copia fuera del repo en `~/Desktop/trm-pilotos-2026-11-26.tar.gz`. Las demos locales que los tenían asignados muestran «página no encontrada». Las v1 se habían borrado el 2026-11-25. Lo aprendido de ellos para cafeterías quedó en `docs/taste/rubro-cafeteria.md`.
