# Proceso del rediseño del panel

Registro de decisiones por etapa. Las maquetas y capturas viven en `.impeccable/panel/` (fuera de git).

## Etapa 2: direcciones y maquetas (2026-11-25)

### Punto de partida
- **Mecanismo**: cada negocio de barrio recibe una página diseñada solo para él, y nada sale sin la firma de Tomi.
- **Escena**: Tomi en su escritorio, de día, una sesión larga; WhatsApp Web abierto al lado.
- **Mundo**: el comercio de barrio argentino y su cultura gráfica.
- **Lo que esta pantalla tiene que probar**: que la cola de decisiones se resuelve a un clic.
- **Lo que el rubro siempre hace** (queda afuera): el dashboard SaaS con tarjetas KPI y barra lateral oscura. Su opuesto previsible es el panel crudo de terminal con monoespaciada.

### Ronda 1 (seed `566b223c`)
- **Lista propia**, ordenada por cuánto conecta con el mundo: talonario de remitos con sello, señalética del Subte, Guía Filcar, Páginas Amarillas, pruebas de imprenta, formularios de Correo Argentino y pizarra de almacén.
- **Sorteo**: salió el 7 (pizarra de almacén).
- **Rivales del catálogo**:
  - Tablero de estación y grilla Crouwel: competitivos.
  - Atlas estelar, mapa de zoológico, marketing monocromo y catálogo de personajes: descartados, y lo útil de cada uno pasó a la sorteada.
- **Opciones mostradas**: A Pizarra del almacén, B Talonario y sello, C Grilla de estudio, D Tablero de estación.
- **Respuesta de Tomi**: "otra ronda".

### Ronda 2 (re-roll 1)
- **Lista nueva**: Subte, Guía Filcar, Páginas Amarillas, tabla de posiciones del fútbol, pruebas de imprenta, Correo Argentino, toldos y vidrieras de barrio. La libreta de fiado quedó afuera por ser casi igual al talonario ya mostrado.
- **Sorteo**: salió el 7 (vidriera de barrio).
- **Rivales**:
  - Carteles de aeropuerto: competitivo, porque gana en claridad.
  - Casete, app cálida, catálogo de convención, Factory Records e Ikeda: descartados.
- **Opciones mostradas**: A Vidriera de barrio, B Subte de Buenos Aires, C Carteles de aeropuerto.
- **Elección de Tomi: A. Vidriera de barrio.** Pidió prototipar solo esa.

### Dirección elegida: Vidriera de barrio
- **Idea**: la demo de cada prospecto es su vidriera nueva. El panel muestra la miniatura real de cada demo junto a la decisión que falta.
- **Paleta**:
  - Verde de toldo (`#1d4634`) en la barra superior.
  - Fondo claro verde grisáceo y superficies blancas planas.
  - Amarillo vinilo (`#f6c31c`) solo en la próxima acción.
  - Un tono pálido por familia de estado, con texto oscuro del mismo tono: firma (violeta), listo (verde), preparando (ocre), enviado (azul), respondió (rosa), cerrado (gris).
- **Tipografía**: Archivo, de Omnibus-Type, una fundidora de Buenos Aires. Variable, con eje de ancho: normal para la interfaz y condensada para los nombres de negocio, como letra de vinilo. Licencia OFL. En el prototipo está como TTF local; en la Etapa 3 entra como archivo local en `src/app/fonts/`.
- **La vidriera**:
  - Miniatura de la demo en un marco de aluminio con marquesina, donde va el nombre y el vinilo "Sin publicar" o "Publicada".
  - Vacía con "Pendiente de diseño" si no hay demo.
  - Persiana baja si la demo está revocada o vencida.
- **Lo que tomó de los rivales descartados**:
  - El techo diario visible: "12 de 60" (del casete).
  - El color fuerte solo en lo que se aprieta (de la app cálida).
  - Lo resuelto hoy queda atenuado en la lista (del catálogo de convención).
  - Cada dato aparece una vez por pantalla (de Factory Records).
  - Cifras de ancho fijo (de Ikeda).
- **Movimiento propio**: al publicar, el vinilo de la marquesina pasa a "Publicada · vence 9 dic" con un barrido de 280 ms.

### Prototipos
- **Archivos**: `.impeccable/panel/proto/inicio.html` y `prospecto.html`, más `panel.css`, los íconos lucide y la fuente. Se abren con un servidor local, por ejemplo `python3 -m http.server` en esa carpeta.
- **Capturas**: `.impeccable/panel/shots/inicio-1440.png`, `inicio-390.png`, `prospecto-1440.png` y `prospecto-390.png`.
- **Datos de ejemplo**: negocios ficticios. Las miniaturas salen de la demo construida de Bruma Café y de las maquetas de Bruma y Lumbre.
- **Revisión**: dos rondas de capturas.
  - Se rebalancearon las columnas de la cola.
  - En celular, la próxima acción del prospecto pasó arriba de la vidriera.
  - Se acomodaron las pestañas y los títulos que se cortaban.
- **Pendiente para la Etapa 3**:
  - En la fila "Para diseñar", el plazo casi toca el botón "Copiar resumen".
  - El nombre de la ciudad se corta con puntos suspensivos cuando es largo.

**Aprobación de la Etapa 2:** Tomi respondió "si" (2026-11-25).

## Etapa 3: base del sistema (2026-11-25)

### Tokens (`src/app/globals.css`)
- **Paleta**: los colores de la dirección viven en `@theme` como `--color-*`: toldo, ground, surface, sunk, line, ink, ink-2, ink-3, action, aluminio, urgent, danger y track. Usan otro nombre que las variables de las demos (`--ink`, `--surface`, `--field`…), así que no chocan.
- **Tokens de shadcn**: `--background`, `--foreground`, `--muted-foreground` y los demás apuntan a la paleta nueva. Se borraron el vidrio, el cobre, los degradés del fondo y el modo oscuro.
- **Alias temporales**: `--glass-*`, `--grad-copper`, `text-copper-ink` y `text-sidebar-*` quedan como alias planos hasta que ninguna pantalla los use. Se borran a medida que se rediseña cada pantalla.
- **Utilidades reemplazadas**:
  - `panel`: blanco, borde fino, radio de 10 px, sin sombra.
  - `panel-quiet` y `panel-dark` (aluminio).
  - `field`: 36 px de alto, y 44 px con letra de 16 px en celular.
  - `chip`: etiqueta de 22 px con radio de 4 px.
  - `data-table`: densa, con el encabezado fijo.
- **Utilidades nuevas**:
  - `trm`: raíz del panel, en Archivo y con cifras tabulares.
  - `name-display` (ancho 70 %) y `brand-display` (68 %, mayúsculas).
  - `tone-*`: un tono por estado; da `--tone-bg`, `--tone-fg` y `--tone-solid`.
  - `vinilo-sweep`: el barrido de 280 ms, hecho solo con transform.
  - `persiana`.
- **Lo que no se tocó**: las animaciones `demo-*`, que quedaron byte a byte iguales.
- **Fuente**: Archivo variable (`src/app/fonts/Archivo-latin.woff2`, ya estaba en el repo, con ejes de ancho 62–125 y de peso 100–900). Se carga en `src/components/dashboard/font.ts` (`panelFont`) con `font-stretch: 62% 125%`, y no en el layout raíz. La raíz del panel lleva `panelFont.variable` junto con `trm`. `/login` no la precarga; `/d/[token]` ya precargaba el mismo archivo desde el kit de las demos.
- **Contraste AA**:
  - Texto de estado sobre su fondo: entre 5,75 y 10,62.
  - `ink-2` sobre el fondo: 6,37.
  - `ink-3` se oscureció de `#66736b` a `#5e6b63`, porque daba 4,36 sobre el fondo; ahora da 4,90.
  - Tinta sobre el amarillo: 10,18.

### Funciones puras (`src/lib/ui/`), con tests
- **`status-tone.ts`**:
  - `statusTone(kind, status)` para prospectos, demos, mensajes, aprobaciones y proyectos.
  - "Firma" es siempre lo que espera la aprobación del admin.
  - Un estado desconocido cae en neutro.
  - También están `statusText` y `TONE_CLASS`, con clases literales para que Tailwind las genere.
- **`next-action.ts`**:
  - `demoNextAction`: sigue el flujo real de `demos/[id]/page.tsx` y, con la demo publicada, los mensajes por canal.
  - `leadNextAction`: el orden de prioridad es condiciones por aprobar, respuesta sin contestar, propuesta, proyecto y la demo activa más nueva. Si no hay a quién mandarle la demo publicada, pide un contacto.
  - `buttonVariantFor`: el amarillo queda solo para las firmas.
  - `DEMO_STEPS`: los pasos del stepper.
- **`chart-scale.ts`**:
  - `niceMax` y `linearScale`.
  - `stackSegments`: suma 100 exacto, con un mínimo de 1,5 % para que un estado chico no desaparezca.
  - `funnelBars`: el embudo relativo a la primera etapa, con los perdidos y la mayor caída.
  - `scoreSteps`: la rampa de 5 pasos.
- **Tests**: `tests/unit/ui-status-tone.test.ts`, `ui-next-action.test.ts` y `ui-chart-scale.test.ts`, en total 35 tests nuevos.

### Button (`src/components/ui/button.tsx`)
- **Variantes**:
  - `firma`: amarillo, solo para la próxima acción cuando es una firma.
  - `default`: tinta sólida.
  - `outline`, `secondary`, `ghost`, `destructive` y `link`.
- **Tamaños**: `default` (36 px), `sm` (30 px), `lg`, `icon` e `icon-sm`. En celular todos llegan a 44 px.
- **Cambios**: se quitaron `xs`, `icon-xs` e `icon-lg`, que nadie usaba. El foco tiene un contorno de 2 px en tinta.

### Componentes (`src/components/dashboard/`)
- **Pantalla**:
  - `PageHeader`: migas, título y título con nombre angosto.
  - `NextAction`: borde de tinta, y borde fino si es pasiva.
  - `StatusBadge` y `ToneTag`.
- **Listas y navegación**:
  - `DataTable`: la fila entera es clickeable con un solo link estirado; tiene orden por columna con `aria-sort` y en celular se vuelve lista.
  - `FilterBar`: chips con contador, como links.
  - `Tabs`: links con `aria-current`.
  - `Stepper`.
- **Contenido**:
  - `EmptyState`.
  - `FormField`: le pone al control id, `aria-describedby` y `aria-invalid`.
  - `Thread`.
  - `Stat` y `StatGroup`.
- **Gráficos en SVG propio**: `FunnelChart` (la mayor caída va en color y dicha en texto) y `StackedBar` (los números y links van en la leyenda).
- **De la dirección**: `Vidriera` (chica y grande, con marquesina, vinilo y persiana) y `ScoreRamp`.

### Muestrario
- **Página**: `src/app/dev/componentes/page.tsx`. Solo existe en desarrollo y en producción responde 404. Pasa por el login, como todo el panel.
- **Capturas**: `.impeccable/panel/shots/etapa3-componentes-1440.png`, `etapa3-componentes-390.png` y `etapa3-foco-fila-1440.png` (foco de teclado en una fila de la tabla).
- **Arreglos que salieron de las capturas**:
  - En 390 px la página se desbordaba a 683 px. Los textos solo para lectores de pantalla (`sr-only`) escapaban del contenedor con scroll; los contenedores con scroll ahora son `relative`.
  - El link-botón medía 22 px en celular; ahora tiene 44 px de alto mínimo.
  - La leyenda de la barra apilada truncaba las etiquetas.
- **Medido en 390 px**: ancho de página de 390, y 0 controles de menos de 44 px.

### Estado de las pantallas actuales
- Inicio, Prospectos y Demos cargan con los tokens nuevos, en un aspecto de transición: la barra lateral y la superficie todavía son las de antes. Se rediseñan desde la Etapa 4.
- El aviso de Next sobre `Date.now()` mientras se prerenderiza (`/`, `/demos`, `/aprendizaje`) ya estaba antes de esta etapa.

### Pendientes que pasan a otras etapas
- **Etapa 5 (Inicio)**: el plazo junto a "Copiar resumen" y las ciudades largas truncadas.
- **Etapa 8 (Demos)**: la vista previa de la demo dentro del panel tiene que quedar con la fuente de la demo y no con la del panel. Hoy el panel todavía no usa `trm`, así que no cambió nada.

### Verificación
- **`npm run lint`**: 0 problemas. Se agregó `.impeccable/**` a los ignores de ESLint y `.impeccable/panel/` a `.gitignore`, porque las maquetas van fuera de git.
- **`npm run typecheck`**: sin errores.
- **`npm test`**: 46 archivos y 363 tests, todos pasan (antes eran 328).
- **`npm run build`**: compila y genera las 19 páginas.

**Aprobación de la Etapa 3:** Tomi respondió "si" (2026-11-25).
## Etapa 4: marco del panel y login (2026-11-25)

### Toldo (`src/components/dashboard/topbar.tsx`)
- **Reemplaza la barra lateral**: `sidebar.tsx` se borró. Arriba va una barra verde de 56 px, fija al hacer scroll, con la marca "TRM Estudio", la navegación, el buscador y el botón de salir.
- **Navegación** (`src/lib/ui/nav.ts`): Hoy, Prospectos, Aprobaciones, Conversaciones, Demos, Proyectos, Métricas, Aprendizaje y Ajustes. Conversaciones aparece como "Pronto" y sin link hasta la Etapa 9. La pestaña activa lleva una línea blanca abajo y `aria-current="page"`.
- **Contadores**: Aprobaciones cuenta las demos por aprobar o aprobadas sin publicar y los mensajes salientes por aprobar. Conversaciones cuenta los prospectos cuyo último mensaje es entrante. Si una consulta falla, ese contador no se muestra. El lector de pantalla lee, por ejemplo, "Aprobaciones, 12 pendientes".
- **Por ancho**:
  - Desde 1440 px entra todo con aire.
  - Entre 1280 y 1439 px los links se acercan (9 px de relleno) y el buscador se achica a unos 210 px. Con contadores de dos cifras la navegación entra entera (815 px).
  - Entre 768 y 1279 px queda el buscador a la vista y la navegación pasa a un botón "Menú" de 44 px. El menú abre en tres columnas, con el email y "Salir" abajo.
  - Debajo de 768 px el menú es una lista de una columna con el buscador y "Salir". Si hay contadores, el botón "Menú" lleva un punto amarillo.
- **Teclado**: "Saltar al contenido" es lo primero (44 px, amarillo). Después vienen la marca, los links, el buscador y salir. El foco sobre el toldo es amarillo; en los links va por dentro, para no cortarse con el borde. Escape cierra el menú y devuelve el foco al botón. El menú se cierra al navegar.
- **Buscador**: manda a `/leads?q=…`. Probado con "Steinhaus": 1 resultado.

### Layout (`src/app/(dashboard)/layout.tsx`)
- El contenedor lleva `panelFont.variable trm`, así que todo el panel ya está en Archivo.
- Mientras carga muestra el toldo vacío y "Cargando…".
- `main` tiene un ancho máximo de 1520 px y el id `contenido`, que es el destino del salto.

### Login (`src/app/(auth)/login/`)
- Una tarjeta con cabecera verde, campos con `FormField` y el botón amarillo "Entrar", que pasa a "Entrando…" mientras espera.
- El error de credenciales va con `role="alert"` y queda asociado a los campos.
- El título de la pestaña ahora es "TRM Estudio".

### Limpieza
- Se borraron los alias que ya nadie usaba: `--color-sidebar-*`, `--shadow-card`, `--radius-card`, `--radius-nav`, `--glass-bg`, `--glass-solid`, `--glass-hover`, `--shadow-glass` y `--grad-copper`.
- Quedan `--color-copper(-ink)`, `--glass-edge` y `--grad-copper-x`, porque los usan Inicio, Prospectos y Demos hasta que se rediseñen.
- `--radius-control` (6 px) pasa a ser un token propio: lo usan Button, FilterBar y el toldo.

### Arreglos que salieron de probar
- En 1280 px, con contadores de dos cifras, "Ajustes" quedaba tapado por el buscador. La navegación ya no se achica (lo hace el buscador) y los links se acercan entre 1280 y 1439 px.
- En 1024 px, con el menú abierto, un email largo empujaba "Salir" fuera de la pantalla. La fila de salir ahora va abajo, a lo ancho, y el email se corta con puntos suspensivos.
- "Saltar al contenido" medía 20 px, porque `not-sr-only` le quitaba el relleno. Ahora mide 44 px.
- El contorno de foco de los links tardaba 150 ms en ponerse amarillo, porque la transición incluía el color del contorno. Ahora la transición solo cambia el fondo y el texto.
- La barra lateral vieja recortaba lo que se desbordaba. En Inicio, en 390 px, la grilla de una columna crecía a 402 px; ahora usa `grid-cols-1`. Las 10 pantallas del panel miden 390 px de ancho en 390.

### Capturas (`.impeccable/panel/shots/e4/`)
- Login: `login-1440`, `login-error-1440` y `login-error-390`.
- Marco con datos reales (0 contadores): `shell-1440`, `shell-1280`, `shell-1024` y `shell-390`.
- Menú abierto: `menu-1024` y `menu-390`.
- Con muchos datos (12 aprobaciones, 3 conversaciones y un email largo, en el muestrario): `counts-1440`, `counts-1280`, `counts-menu-1024`, `counts-menu-768`, `counts-390` y `counts-menu-390`.
- Foco: `skip-link-1440`, `focus-nav-1440` y `focus-search-1440`.

### Uso real
- Login con clave mala: vuelve a `/login?error=invalid` con el aviso. Login bueno: entra a `/`.
- Salir: vuelve a `/login`, y entrar a `/demos` sin sesión manda a `/login`.
- En el buscador, Enter lleva a `/leads?q=Steinhaus` con 1 fila.

### Accesibilidad
- axe (wcag2a y wcag2aa): 0 violaciones en el login con error, en el toldo en 1440 y en el menú abierto en 1024 y 390.
- En celular, todos los controles del toldo y del menú miden 44 px o más.

### Aviso de Next sobre `Date.now()`
- En el build de producción, el aviso "encountered the unstable value `Date.now()` while prerendering" aparece en todas las rutas del panel cuando se prefetchean los links del toldo. Antes lo había visto en `/`, `/demos` y `/aprendizaje`, en desarrollo.
- La causa probable es que `supabase.auth.getUser()` (dentro de `requireAdmin`) llama a `Date.now()` para revisar si la sesión venció. Eso no cambió en esta etapa. No comparé contra el layout viejo en producción.
- Las páginas cargan bien igual. Arreglarlo implica tocar `requireAdmin` (por ejemplo, con `await connection()`), y eso queda fuera de esta etapa salvo que lo pidas.

### Verificación
- **`npm run lint`**: 0 problemas.
- **`npm run typecheck`**: sin errores.
- **`npm test`**: 47 archivos y 374 tests, todos pasan (11 nuevos, de `ui-nav.test.ts`).
- **`npm run build`**: compila y genera las 19 páginas.

**Aprobación de la Etapa 4:** Tomi respondió "si" (2026-11-25).

## Etapa 5: Inicio y Métricas (2026-11-25)

### Hoy (`src/app/(dashboard)/page.tsx` y `_hoy/`)
- **Encabezado**: cuántas decisiones hay y el primer plazo ("vence en 3 h"), la fecha, el estado del piloto automático, "Envíos pausados" (link a Ajustes) y "Mandados hoy".
- **Cola** (`queue.tsx`): cuatro grupos en este orden: Esperando tu firma, Para contestar, Listo para mandar y Para preparar. Muestra hasta 6 filas por grupo y después un link "Ver todas" a su pantalla. Cada fila lleva la vidriera con la miniatura guardada, el negocio, qué es, la etiqueta, el plazo y el verbo. Al final va "Resuelto hoy", que sale de la auditoría.
- **Atril** (`atril.tsx`, desde 1280 px): elegir una fila (`?sel=`) abre al costado la vista previa en vivo de la demo, el texto del mensaje (el `{{LINK}}` se ve como "link a la demo"), el hilo o las condiciones, con una sola próxima acción. Queda fijo al hacer scroll. Debajo de 1280 px la fila lleva a la pantalla donde se resuelve.
- **Acciones** (`_hoy/actions.ts`): `hoyAction` solo encadena las server actions que ya existían (decideApproval, publishDemo, requestApproval, decideSendApproval, sendMessage y decideTermsApproval) y refresca. No toca la lógica de aprobaciones.
- **Abajo**: la barra apilada de dónde está cada prospecto y los 4 nuevos sin revisar con mejor score.
- **Estados**: si falla una consulta aparece un aviso y no se muestra "Nada para decidir hoy". El vacío ofrece "Buscar en el mapa" y "Revisar los N nuevos".
- **Funciones puras con tests**: `src/lib/ui/today.ts` y `today-queue.ts` (32 tests).

### Miniaturas guardadas
- `thumb.jpg` de 640 × 400 en la carpeta de cada página a medida, capturado desde `/dev/pagina/<clave>`, una ruta solo de desarrollo que en producción responde 404. `demoThumb()` está en `src/lib/ui/thumbs.ts`, y el test `ui-thumbs` exige la miniatura (menos de 120 KB) para cada página registrada.
- Hechas: `bruma-cafe-v2` y `lumbre-cafe-v2`. Se agregó el paso a `docs/DEMO_A_MEDIDA.md` y a la skill demo-a-medida.

### Métricas (`src/app/(dashboard)/metricas/page.tsx`)
- **Embudo** en `FunnelChart`: por defecto muestra todos los prospectos (la suma de los grupos, porque cada prospecto cae en uno solo). Arriba va la frase de la mayor caída con números, por ejemplo: "De 142 en «Contactables», 2 llegaron a «Mensaje aprobado» (1,4 %)". Al lado hay un botón que lleva adonde se destraba esa etapa.
- **Tabla de detalle** por campaña, rubro, plantilla o versión de mensaje (pestañas). La celda de la mayor caída va en color y también se dice en texto. Al elegir una fila se ve su embudo arriba (`?grupo=`). En celular la tabla pasa a lista.
- **Período**: Todo, 30 o 7 días, como chips arriba a la derecha.
- **Nombres**: los rubros llevan mayúscula, las plantillas su nombre y las versiones van en castellano (`src/lib/ui/metrics.ts`, 10 tests).
- **Texto**: la nota explica la muestra chica (menos de 30), la raya (—) cuando la etapa anterior está en cero, y por qué un porcentaje puede pasar de 100 %. El error es amable y nombra la migración correcta (20261101100000, el texto viejo decía 20261030100000).
- `formatRate` ahora usa coma decimal ("2,5 %").

### Arreglos que salieron de probar
- **Foco de los botones**: `outline-none` dejaba `--tw-outline-style` en `none` y el contorno de `focus-visible` nunca se veía en ningún `Button` del panel (venía de la Etapa 3). Se agregó `focus-visible:outline-solid`.
- **Encabezados de tabla**: `.data-table th { text-align: left }` le ganaba a `text-right`. Ahora solo se alinea a la izquierda lo que no tiene `text-right`.
- **"Resuelto hoy"** usaba `opacity-60` y fallaba el contraste (axe). Ahora la vidriera va en gris y el texto en `ink-2`.
- **Fechas viejas**: `when()` mostraba "28/10"; ahora muestra "28 oct", como el resto.
- **Columnas de la cola**: con el atril abierto, el nombre del negocio se cortaba enseguida. Tiene más lugar y la etiqueta, el plazo y el verbo quedan con ancho fijo, así se alinean entre filas.
- **Teclado**: para llegar al atril había que pasar por toda la cola. Se agregó un salto "Ir a la decisión elegida", visible al tener foco, que lleva el foco al atril.

### Capturas (`.impeccable/panel/shots/etapa5/`)
- **Uso real**: `flow-1` a `flow-6`.
- **Muchos datos** (fixture local de 14 prospectos, ya borrado): `inicio-1440-muchos`, `inicio-1280-muchos`, `inicio-390-muchos`, `atril-terms`, `atril-reply`, `atril-mandar`, `atril-preparar` y `atril-sticky`.
- **Vacío y error**: `inicio-*-vacio-error`, `metricas-*-vacio` y `metricas-*-error`.
- **Métricas**: `metricas-1440`, `metricas-1440-rubro`, `metricas-390-rubro` y `metricas-7dias`.
- **Foco**: `foco-saltar`, `foco-fila`, `foco-boton` y `metricas-foco-fila`.

### Uso real
- Con Cabañas del Arroyo: revisar contenido, pedir firma, "Firmar y publicar" (queda publicada y se muestra el link), redactar el mensaje, pedir aprobación, firmar desde Hoy y mandar (se abrió wa.me). `outreach_paused` se puso en false solo para mandar y volvió a true.
- Métricas: elegir una fila cambia el embudo, y cambiar el período conserva el grupo elegido.

### Accesibilidad
- axe (wcag2a y wcag2aa): 0 violaciones en Hoy (1440 y 390, con muchos datos), en Hoy con el atril de un mensaje y en Métricas (1440 y 390).
- En 390 px, 0 controles de menos de 44 px en Hoy y en Métricas, y el ancho de página es 390.
- Teclado en el build de producción: saltar al contenido, toldo, filas de la cola (Enter elige y el foco queda en la fila), salto al atril, botones con contorno de 2 px, chips, pestañas y filas de la tabla.

### Verificación
- **`npm run lint`**: 0 problemas.
- **`npm run typecheck`**: sin errores.
- **`npm test`**: 51 archivos y 423 tests. Pasan 420. Fallan 3 de `custom-pages.test.tsx`, todos de `lumbre-cafe-v2`, la demo que está armando otra sesión: le faltan las pasadas de impeccable en su PROCESO y su componente usa `window.matchMedia` en el test. No son de esta etapa y no los toqué; solo le agregué `thumb.jpg`.
- **`npm run build`**: compila y genera las 20 páginas. Sigue el aviso de `Date.now()` de la Etapa 4.

**Aprobación de la Etapa 5:** Tomi respondió "si" (2026-11-25).

## Etapa 6: Prospectos (2026-11-25)

### Lista (`src/app/(dashboard)/leads/page.tsx`)
- **Encabezado**: el total y un link a "N nuevos sin revisar" (ordenados por score). Arriba a la derecha van "Recalcular scores" (dice "Recalculando…" mientras corre), "Agregar" y la acción principal, "Buscar en el mapa". En celular la principal va primero.
- **Filtros**: chips por estado con su contador y un punto del tono. Los contadores respetan la búsqueda y el filtro de web. Al lado van el buscador por nombre, que conserva filtros y orden, y los chips de web (con y sin, sin página, con web propia). A la derecha dice "Mostrando 1 a 50 de 142".
- **Tabla** (`DataTable`): Negocio con rubro, Ciudad, Web (web propia, solo redes, sin página o sin dato), Contacto (teléfono, email, los dos o sin contacto), Score como rampa, Estado con su tono y Alta. La fila entera abre la ficha. El encabezado queda fijo con scroll interno. Se ordena por nombre, score o alta; tocar la columna activa invierte el sentido y `aria-sort` lo anuncia. Muestra 50 por página, con Anterior y Siguiente.
- **Celular**: lista con nombre, score, "Sin página · rubro · ciudad" y estado.
- **Estados**: sin ningún prospecto (sin filtros a la vista, con "Buscar en el mapa" y "Agregar"), filtros sin resultados ("Sacar los filtros"), página vacía y error de carga.
- **Funciones puras con tests** (`src/lib/ui/leads-list.ts`, 12 tests): `parseListParams`, `listHref`, `keptFields`, `sortLink`, `webLabel`, `contactLabel` y `rangeLine`. `?sort=score`, que usan otros links, sigue andando.

### Agregar (`leads/new/`)
- Dos paneles: "Uno por uno", agrupado en Negocio, Dónde está y Contacto, con `FormField` y "(opcional)"; y "Desde un CSV", con las columnas explicadas y el selector de archivo con los tokens nuevos.
- **Lo escrito no se pierde con un error**: con `action={fn}` React vaciaba el formulario al volver. Ahora se manda desde `onSubmit` en una transición, y las server actions no cambiaron.
- El botón dice "Guardar y abrir la ficha", porque eso es lo que hace.

### Buscar en el mapa (`leads/search/`)
- **Formulario**: rubro, ciudad, provincia y "Buscar" en una fila. En celular el filtro "Solo negocios sin página" queda antes del botón. También conserva lo elegido si OSM falla.
- **Resultados**: una tabla seleccionable con casilla por fila, "Marcar todos" (con estado intermedio), la fila clickeable, dirección, teléfono y web. "Ya cargado" va apagado y sin casilla. En celular es una lista con casillas de 44 px.
- **Barra fija abajo**: "Importar N marcados", con el resultado y "Ver los nuevos". Lo importado queda como "Importado recién" y se desmarca, para no mandarlo dos veces. Los marcados viajan igual que antes (un `pick` por negocio).

### Uso real
- **Lista**: ordenar por score (las dos direcciones), por nombre y alta; ir a la página 2; filtrar por sin página; buscar con filtros puestos (los conserva); y un filtro sin resultados.
- **Recalcular scores**: corrió, el botón mostró "Recalculando…" y la auditoría registró 16 cambios.
- **Agregar**: con una web repetida dio "Ya existe un prospecto con esa web." y el formulario conservó todo. Sin la web, guardó y abrió la ficha. El CSV de 3 filas dio "2 creados, 0 repetidos, 1 con problemas" y "Fila 4: Falta el nombre del negocio."
- **Buscar en el mapa**: Overpass no respondía (overpass-api.de devolvía 406 y kumi no contestaba). Se vio el error y el formulario conservó lo elegido. Para la tabla usé resultados de prueba con un desvío temporal en `searchLeads`, que ya saqué. Con ellos probé desmarcar todo, marcar 3 por fila y por casilla, que "Ya cargado" no se pudiera marcar, e importar 3 de verdad.
- Los 6 prospectos "Ficticio Mapa" que se crearon se borraron.

### Capturas (`.impeccable/panel/shots/etapa6/`)
- **Lista**: `lista-1440`, `lista-390`, `lista-390-top`, `lista-scroll-1440` (encabezado fijo), `lista-busqueda-1440`, `lista-vacia-filtro-1440`, `lista-vacio-*` y `lista-error-*`.
- **Agregar**: `agregar-1440`, `agregar-390`, `agregar-error-1440` y `agregar-csv-1440`.
- **Mapa**: `mapa-390`, `mapa-error-1440`, `mapa-resultados-1440`, `mapa-resultados-390`, `mapa-marcados-1440` y `mapa-importado-1440`.

### Accesibilidad (build de producción)
- axe (wcag2a y wcag2aa): 0 violaciones en la lista (página 1 y 2), Agregar y Buscar en el mapa, en 1440 y 390, con resultados incluidos.
- En 390 px el ancho es 390 en las cuatro pantallas, y 0 controles de menos de 44 px. Quedan fuera los links dentro de una frase, que son excepción de WCAG.
- **Teclado**: chips, buscador, chips de web, encabezados de orden y filas (Enter abre la ficha), todos con contorno visible.

### Otros
- Un `next start` viejo había quedado escuchando en 3200 y mezclaba builds. Lo cerré y repetí las mediciones con el build nuevo.
- Los alias `--color-copper(-ink)` y `--glass-edge` ya no se usan en Prospectos. Queda `outreach-panel.tsx` (Etapa 7).

### Verificación
- **`npm run lint`**: 0 problemas.
- **`npm run typecheck`**: sin errores.
- **`npm test`**: 52 archivos y 435 tests, todos pasan. Los 3 de `lumbre-cafe-v2` de la Etapa 5 ya pasan; los arregló la otra sesión.
- **`npm run build`**: compila y genera las 20 páginas. Sigue el aviso de `Date.now()`.

**Aprobación de la Etapa 6:** Tomi respondió "Sí, seguí" (2026-11-25).

## Etapa 7: Detalle de prospecto (2026-11-25)

### Encabezado (`src/app/(dashboard)/leads/[id]/page.tsx`)
- **Tres columnas en 1440**: la vidriera con la captura de la demo, la ficha y la próxima acción.
  - La vidriera enlaza a la demo. Si no hay demo, queda vacía con "Todavía no tiene demo".
  - La ficha lleva el nombre angosto, rubro, ciudad y provincia, el estado y seis datos: score, web, contacto, demo, conversación y cuándo se encontró.
  - La próxima acción sale de `leadNextAction`, la misma de Hoy.
- **Entre 768 y 1279 px**: vidriera y ficha arriba, y la próxima acción abajo a todo el ancho.
- **Celular**: primero la ficha, después la próxima acción y al final la vidriera. Si no hay demo, la vidriera no se muestra.
- **El botón de la próxima acción** (`actionTarget`):
  - Lo que se firma viendo el texto o la vista previa (la demo o el mensaje) lleva a la demo.
  - Las condiciones se aprueban o rechazan acá mismo, con el proyecto y el precio a la vista.
  - "Crear la demo a medida" la crea y abre la demo.
  - "Contestar" lleva a la pestaña Conversación, al formulario, y "Armar la propuesta", a la pestaña Propuesta.
- **Cambio en el texto de "Contestarle"**: decía "Registrá lo que le mandes en la conversación", pero el formulario registra lo que respondió el prospecto. Ahora dice "Leé lo que mandó y contestale por el mismo canal".

### Pestañas (en la URL, `?tab=`, sin subir al principio de la página)
- **Resumen**:
  - "Por qué tiene N": cada aporte al score con su barra.
  - El recorrido: los últimos 8 eventos de auditoría del prospecto, sus demos, mensajes y proyectos, más el alta.
  - Web actual: el análisis en una lista de dos columnas y "¿Web vieja?" con sus señales y su evidencia. Si solo tiene redes, explica que cuenta como sin web.
  - Las notas, si hay.
- **Conversación**: el hilo con `Thread` y "Registrar una respuesta", que usa la misma `registerReply`. Si falla, lo escrito queda; si sale bien, el formulario se limpia. Sin mensajes, explica que el primero sale desde la demo.
- **Propuesta**:
  - Cada proyecto lleva su estado, precio y notas, el estado de las condiciones con su acción y el cambio de estado.
  - Sin propuestas, el formulario va abierto; si ya hay, queda plegado en "Cargar otra propuesta".

### Lateral
- **Contacto y negocio, editables en el lugar** (`inline-field.tsx`):
  - Teléfono, email, dirección, web, nombre, rubro, ciudad y provincia. El lápiz (o el + si falta) abre el campo con el foco adentro.
  - Enter guarda y Escape cancela. Al cerrar, el foco vuelve al lápiz y queda "Guardado".
  - Si hay un error, aparece debajo del campo, enlazado con `aria-describedby`, y lo escrito queda.
  - Usa `updateLead` sin cambios: manda los demás datos como campos ocultos. Reemplaza a `edit-form.tsx`, que se borró.
- **Estado y reunión**: el selector con "Guardar" y "Registrar reunión" o "Quitar reunión".
- **Demos**: cada una con su miniatura, el diseño, la fecha y el estado. "Crear demo a medida" o "Crear otra demo" aparece cuando no es la próxima acción.
- **Origen y país**, o la atribución de Overture si corresponde.
- **Zona de peligro** al final: "Dar de baja" pide confirmar ("¿Seguro? No se le va a poder escribir más."). El foco va a "Cancelar" y vuelve al botón al cerrar.

### Piezas nuevas
- **`SubmitButton`** (`src/components/dashboard/submit-button.tsx`): un botón con `useFormStatus` para las acciones de servidor que no devuelven estado. Muestra "Analizando…", "Creando…", "Aprobando…" y similares.
- **`Tabs`** acepta `scroll={false}`.
- **Funciones puras con tests** (`src/lib/ui/lead-detail.ts`, 13 tests): `parseLeadTab`, `leadTabHref`, `termsByProject`, `actionTarget`, `eventLine`, `sourceLabel`, `pointsWidth` y `conversationFact`.

### Uso real (Supabase local, prospecto ficticio "Ficticio - Hostería Los Pinos")
- **Datos de prueba**: `.impeccable/panel/fixture-prospecto.sql`, `fixture-prospecto-muchos.sql` y `fixture-prospecto-clean.sql`. Dejan una web propia analizada y revisada, cuatro respuestas y dos propuestas. Los mensajes salientes enviados no se pudieron cargar porque la base los frena mientras los envíos estén pausados, y lo dejé así.
- **Edición en el lugar**:
  - El email se guardó: el score se recalculó y el foco volvió al lápiz.
  - El teléfono "123" dio "Teléfono inválido: 123", con el valor conservado y `aria-invalid`.
  - Escape cerró sin guardar.
- **Estado y reunión**: el estado pasó a Contactado y se registró la reunión.
- **Respuesta**: se guardó, el formulario se limpió y el prospecto pasó a "Respondió". La próxima acción pasó a "Contestarle".
- **Propuesta y condiciones**:
  - El precio "abc" dio el error y se conservó el nombre. Con un precio válido, la propuesta se guardó.
  - "Pedir aprobación de condiciones" llevó la próxima acción a "Aprobar las condiciones", con botón amarillo.
  - Al aprobar pasó a "Pasar el proyecto a «En curso»". Al cambiar el estado, el proyecto quedó En curso y el prospecto Ganado.
- **Baja**: probé confirmar, cancelar y confirmar de nuevo. Quedó "Baja registrada", el prospecto descartado y la próxima acción "Sin acción". Borré las 2 filas de prueba de la lista de bajas.
- **Crear demo** desde la próxima acción: la creó y abrió `/demos/<id>`.
- **Limpieza**: al final borré el prospecto ficticio y todo lo suyo, menos la auditoría, a la que la base solo deja agregar.

### Capturas (`.impeccable/panel/shots/etapa7/`)
- **Con demo publicada**: `bruma-1440`, `bruma-390` y `bruma-conv-390`.
- **Prospecto nuevo**: `pinos-1440`, `pinos-390`, `pinos-conversacion-1440`, `pinos-propuesta-vacia-1440` y `pinos-condiciones-1440`.
- **Muchos datos**: `pinos-muchos-1440`, `pinos-muchos-conv-1440`, `pinos-muchos-prop-1440`, `pinos-muchos-390` y `pinos-prop-390`.
- **Errores**: `contacto-error` (campo), `error-1440` y `error-390` (no carga el prospecto), y `error-parcial-1440` (falla una consulta secundaria).
- **Nuevo `shot-tall.sh`**: agranda la ventana al alto de la página. Con `--full`, el modo sin ventana captura el vinilo de la vidriera a medio barrido ("SIN DE"); en el navegador se ve entero. Las capturas que tienen ese corte son `pinos-1440`, `pinos-condiciones-1440` y `pinos-propuesta-vacia-1440`.

### Accesibilidad (servidor de desarrollo)
- **axe** (wcag2a, wcag2aa, wcag21aa y best-practice): 0 violaciones en 1440 y 390. Probé Resumen, Conversación y Propuesta en los dos prospectos, y también con un campo en edición con error, la confirmación de baja y "Cargar otra propuesta" abierto.
- **390 px**:
  - Había un desborde a 415 px: las grillas sin columnas explícitas crecían con el nombre largo de una demo. Lo arreglé con `grid-cols-1`.
  - Ahora el ancho es 390 y no hay ningún control de menos de 44 px.
- **Teclado**: recorrí la página entera con Tab y todos los controles tienen contorno o anillo visible. El orden es ficha, próxima acción, vidriera, pestañas, contenido, lateral y baja.
- **Nombres repetidos**: la miniatura de cada demo en el lateral quedó `aria-hidden`, porque repetía el nombre del link.

### Verificación
- **`npm run lint`**: 0 problemas.
- **`npm run typecheck`**: sin errores.
- **`npm test`**: 53 archivos y 448 tests, todos pasan.
- **`npm run build`**: compila y genera las 20 páginas.
- **`next start`**: el detalle carga con el build de producción. Sigue el aviso de `Date.now()` al prerenderizar, que también aparece en `/leads/[id]` y en las demás rutas del panel. Es el aviso heredado de `requireAdmin`, sin tocar.
- Los alias `--color-copper(-ink)`, `--glass-edge` y `--grad-copper-x` siguen en `demos/[id]/outreach-panel.tsx`, que es de la Etapa 8 (no del detalle de prospecto, como decía la Etapa 6).

**Aprobación de la Etapa 7:** Tomi respondió "Sí, seguí" (2026-11-25).

## Etapa 8: Demos (2026-11-25)

### Lista (`src/app/(dashboard)/demos/page.tsx`)
- **Encabezado**: el total y un link a "N pendientes de diseño", que abre ese filtro.
- **Filtros en chips con contador**: Todas, Sin diseño, En preparación, Esperando aprobación, Aprobadas, Publicadas y Cerradas. Cada chip lleva el color de su estado. La lista y el contador usan la misma consulta, así que no se contradicen.
- **Tabla** (`DataTable`, la fila entera abre la demo):
  - Negocio con la miniatura de la vidriera: con la captura, "Pendiente de diseño", "Sin vista previa" o con la persiana baja si está cerrada.
  - Diseño: el nombre de la página a medida, de la plantilla o "Diseño generado". Si la página no está registrada, lo dice.
  - Estado en color, y el próximo paso con `StepMeter` (cinco marcas, la actual en tinta) y su título. Sale de `demoNextAction`, el mismo que usa el detalle.
  - Aperturas, vencimiento (solo si está publicada) y fecha de creación.
- **Celular**: cada demo es una fila con miniatura, nombre, estado y próximo paso.
- **Estados**: sin demos (lleva a Prospectos), filtro sin resultados ("Ver todas"), error de carga y error parcial (no se pudieron leer los mensajes). Se muestran las 100 más nuevas y se avisa si hay más.

### Detalle (`src/app/(dashboard)/demos/[id]/page.tsx`)
- **Encabezado**: nombre, rubro, ciudad, diseño y estado, con "Ver prospecto".
- **Stepper** Diseño → Contenido → Aprobación → Publicada → Enviada, con el paso actual destacado. En celular solo el paso actual muestra su nombre, así entran los cinco sin scroll.
- **Columna izquierda**, en orden:
  1. La próxima acción (`NextAction`) con sus datos y su único botón principal.
  2. El link recién generado, si lo hay, con "Copiar".
  3. El link público con "Generar link nuevo".
  4. El diseño, con "Quitar página".
  5. En borrador, el editor de contenido. Si todavía falta el diseño, el contenido queda plegado en "Adelantar el contenido". Fuera de borrador, el contenido publicado como resumen.
- **Columna derecha**: la vista previa fija (`sticky`) dentro de la vidriera, renderizada a 1440 y achicada con zoom según el ancho. Tiene scroll propio y se puede enfocar con el teclado. En celular va debajo, y no se muestra si no hay diseño.
- **Revocar** al final, en zona de peligro: pide confirmar, el foco va a "Cancelar" y vuelve al botón al cerrar.
- Si no se puede leer el ajuste de envíos, se trata como pausado: nunca se ofrece mandar a ciegas.

### Paneles
- **`content-form.tsx`**: el formulario con `FormField`. Si falla, lo escrito queda. Avisa "Hay cambios sin guardar" y "Guardado". El id es `contenido-demo`, porque `#contenido` ya es el salto del marco. "Pegar texto" y "Redactar el texto con IA" van plegados.
- **`publish-panel.tsx`**: el link sigue a la vista cuando la demo pasa de aprobada a publicada, con botón para copiar. Revocar tiene confirmación.
- **`outreach-panel.tsx`**: un formulario por canal. Muestra cada estado: sin contacto, sin mensaje, borrador, esperando aprobación, aprobado, aprobación vencida y enviado. "Pedir aprobación" guarda el texto antes de pedirla. Con los envíos pausados, "Mandar" queda deshabilitado y se explica por qué. `SendButton` se exporta para Aprobaciones (Etapa 9).
- Las acciones de servidor (`actions.ts`, `outreach-actions.ts`) no cambiaron.

### Piezas nuevas o cambiadas
- **`src/lib/ui/demos.ts`** (13 tests): filtros y sus links, `designLabel`, `hasDesign`, `shopState`, `viniloText`, `lastOutbound`, `approvalByMessage` (una aprobada gana a una pendiente), `channelStates`, `stepText`, `viewsText` y `contentRows`.
- **`StepMeter`** (`src/components/dashboard/step-meter.tsx`): el paso en cinco marcas, con texto para lectores de pantalla.
- **`Vidriera`** acepta `tall`: el vidrio llena el alto disponible y, debajo de 1024 px, pierde el marco lateral.
- **`Stepper`**: en celular, los pasos que no son el actual muestran solo el número (el nombre queda para lectores de pantalla).
- **`globals.css`**:
  - Se sacaron los alias `--color-copper(-ink)`, `--glass-edge` y `--grad-copper-x`, que ya no usa nadie.
  - Nueva utilidad `demo-stage`: dentro de la vista previa vuelven la fuente Onest, los 16 px y los colores de shadcn que usan las demos. Así la demo se ve en el panel igual que en `/d/[token]`. Resuelve el pendiente de la Etapa 3. También se aplicó a la vista previa del atril de Hoy.

### Uso real (Supabase local, datos ficticios)
- **Datos de prueba**: `.impeccable/panel/fixture-demos.sql` y `fixture-demos-clean.sql`. Son dos prospectos ficticios, "Ficticio - Panadería La Espiga" (demo con plantilla) y "Ficticio - Vivero El Ceibo" (demo sin diseño).
- **Contenido**: un error simulado conservó lo escrito. Al guardar con "Revisé el contenido", la próxima acción pasó a "Pedir aprobación".
- **Publicar**: pedí la aprobación, la aprobé (botón de firma, vence en 6 días) y publiqué. El link apareció con "Copiar".
- **WhatsApp**: redacté, pedí aprobación y aprobé. Con los envíos pausados, "Mandar" quedó deshabilitado. Los despausé solo para la prueba: se mandó (link a wa.me, "Abrir y mandar ahora") y los volví a pausar.
- **Email**: pedí aprobación y la rechacé, y volvió a borrador.
- **Revocar**: probé confirmar, cancelar y confirmar de nuevo. Quedó "La demo ya no es pública" con el estado Revocada.
- **Muchos datos**: cargué 110 demos ficticias más (128 en total). La lista mostró 100 con el aviso "Se muestran las 100 más nuevas de 128" y los contadores cuadraron. Las borré después.
- **Errores**: los simulé pidiendo una columna que no existe, en la lista, en el detalle y en una consulta secundaria del detalle. Ya los saqué.
- **Limpieza**: borré los prospectos ficticios y todo lo suyo. Los envíos quedaron pausados.

### Capturas (`.impeccable/panel/shots/etapa8/`)
- **Antes**: `antes-lista-1440` y `antes-detalle-1440`.
- **Lista**: `lista-1440`, `lista-390`, `filtro-vacio-1440`, `filtro-vacio-390`, `muchos-1440`, `muchos-390`, `lista-error-1440` y `lista-error-390`.
- **Detalle por paso**: `diseno-1440`, `sin-diseno-1440`, `sin-diseno-390`, `borrador-1440`, `borrador-390`, `borrador-390-preview`, `revisado-1440`, `firma-1440`, `aprobada-1440`, `publicada-link-1440`, `publicada-1440`, `publicada-390` y `bruma-1440`.
- **Mensajes**: `mensaje-firma-1440`, `mensaje-pausado-1440` y `mensaje-enviado-1440`.
- **Revocar**: `revocar-confirmar-1440` y `revocada-1440`.
- **Errores**: `detalle-error-1440`, `detalle-error-390` y `detalle-error-parcial-1440`.
- **Foco**: `foco-fila-1440` y `foco-buscador-1440`.

### Accesibilidad
- **axe** (wcag2a, wcag2aa, wcag21aa y best-practice): 0 violaciones en 1440 y 390, en el servidor de desarrollo y en el build de producción. Probé la lista, un filtro vacío, una demo publicada, una sin diseño, una revocada, un borrador con plantilla y Aprobaciones.
- **390 px**: el ancho es 390 en todas. Los únicos controles de menos de 44 px son "Saltar al contenido" (oculto hasta recibir el foco) y la casilla "Revisé el contenido", que está dentro de una etiqueta de 44 px de alto.
- **Teclado**: recorrí con Tab la lista, una demo publicada y un borrador. Todos los controles tienen contorno visible; en las filas y el buscador, el contorno va en el contenedor. El orden es marco, encabezado, próxima acción, vista previa, link, contenido y revocar.

### Queda para revisar
- Si falla la lectura de los mensajes de una demo publicada, el aviso lo dice, pero la próxima acción puede proponer "Redactar el primer mensaje" aunque ya se haya mandado uno.

### Verificación
- **`npm run lint`**: 0 problemas.
- **`npm run typecheck`**: sin errores.
- **`npm test`**: 54 archivos y 461 tests, todos pasan.
- **`npm run build`**: compila y genera las 20 páginas.
- **`next start`**: la lista y el detalle cargan con el build de producción. Sigue el aviso heredado de `Date.now()` al prerenderizar.
- **`impeccable detect --json`** sobre los 10 archivos tocados: `[]`, sin hallazgos.

**Aprobación de la Etapa 8:** Tomi respondió "Sí, seguí" (2026-11-25).

## Etapa 9: Aprobaciones y Conversaciones (2026-11-25)

### Aprobaciones (`aprobaciones/page.tsx`)
- **Encabezado**: "N decisiones te esperan" y, si los envíos están pausados, el link "Envíos pausados" a Ajustes. Si no se puede leer el ajuste, se trata como pausado.
- **Pestañas por tipo, con contador**: Firmar demos, Publicar, Firmar mensajes, Mandar, Condiciones y Sin revisar. Abre en la primera que tenga algo. Cada pestaña es un link (`/aprobaciones?tab=`), así que se puede compartir o volver atrás.
- **Filas densas**: vidriera chica, nombre del negocio, qué hay que decidir, detalle, el texto del mensaje cuando es un mensaje, el plazo de la firma y el link a la demo. Ordenadas por vencimiento.
- **Lote** (`bulk-form.tsx`): en Firmar demos, Firmar mensajes y Publicar. Toda la fila se puede clickear para elegirla (salvo los links). "Elegir todas" muestra el estado intermedio. La barra de abajo queda fija y se pinta cuando hay algo elegido, con "Firmar" y "Rechazar". El resultado dice cuántas salieron y cuántas no, en singular o plural, y la selección se limpia.
- **Mandar** (`row-actions.tsx`): un botón por mensaje. Con los envíos pausados queda deshabilitado y se explica por qué. Al mandar, el link "Abrir y mandar ahora" queda visible aunque la fila ya no esté en la lista.
- **Condiciones**: firmar o rechazar cada una, y el resultado queda a la vista.
- **Estados**: vacío general ("Nada que decidir"), vacío por pestaña, error parcial (dice qué parte no se pudo leer y muestra el resto) y aviso cuando hay más de 50 en una pestaña.
- Si no se pueden leer las firmas, ninguna fila dice "venció": dice "sin datos de la firma".
- El contador de Aprobaciones del menú ahora suma también las condiciones pendientes.

### Conversaciones (`conversaciones/page.tsx`, nueva)
- **Filtros**: Sin contestar y Todas.
- **Lista de hilos**: un hilo por prospecto, con el último mensaje y cuándo fue. Cada uno es un link (`?f=&lead=`).
- **Hilo**: los mensajes de más viejo a más nuevo, con el más nuevo abajo a la vista. La zona se puede enfocar con el teclado. Tiene links a "Ver prospecto" y "Ver demo", y avisa si hay un mensaje sin mandar. `{{LINK}}` se muestra como "link a la demo".
- **Registrar respuesta**: pegar lo que respondió el prospecto y por qué canal. Si está vacío dice "Pegá lo que respondió.". Al guardar se limpia y la lista se actualiza.
- **Celular**: se ve la lista o el hilo, no los dos. El salto "Ir a la conversación elegida" lleva directo al hilo.
- **Estados**: vacío, filtro vacío y error.
- La entrada del menú ahora va a `/conversaciones`.

### Piezas nuevas o cambiadas
- **`src/lib/ui/approvals.ts`** (7 tests): pestañas, sus links, filas, orden por vencimiento y pestaña inicial.
- **`src/lib/ui/conversations.ts`** (5 tests): hilos, filtro, links y entradas del hilo.
- **`row.tsx`**: el cuerpo de fila que comparten todas las pestañas.
- **`reply-forms.tsx`**: acepta un canal por defecto y refresca la página al guardar.
- `money` se exporta desde `today-queue.ts` para reusarlo.
- Las acciones de servidor no cambiaron.

### Uso real (Supabase local, datos ficticios)
- **Lote**: firmé 2 demos juntas y rechacé 1. Publicar en lote las 4 demos de los datos de Hoy falló, como corresponde: esos datos no tienen una firma real. El aviso "no se pudieron" salió bien.
- **Flujo completo con La Espiga**: revisé, pedí la firma, firmé en Aprobaciones y publiqué. Redacté el WhatsApp, pedí la firma y firmé. Con los envíos pausados, "Mandar" quedó deshabilitado. Los despausé solo para la prueba, mandé 2 y los links a wa.me quedaron visibles. Los volví a pausar.
- **Condiciones**: firmé las pendientes.
- **Conversaciones**: registré una respuesta, se guardó y la lista se actualizó.
- **Muchos datos**: `.impeccable/panel/fixture-aprobaciones-muchos.sql` (y `-clean.sql`) carga 62 pendientes. Se muestran 50 con el aviso.
- **Errores**: los simulé pidiendo una columna que no existe. Ya los saqué.
- **Limpieza**: no quedan prospectos ficticios. Los envíos quedaron pausados.

### Capturas (`.impeccable/panel/shots/etapa9/`)
- **Antes**: `antes-1440` y `antes-390`.
- **Pestañas**: `demos-1440/390`, `mensajes-1440/390`, `mandar-1440/390`, `condiciones-1440` y `revisar-1440`.
- **Acciones**: `demos-elegidas-1440`, `barra-1440`, `publicar-resultado-1440`, `condiciones-firmadas-1440`, `publicada-1440`, `mensaje-real-1440`, `mandar-pausado-1440` y `mandado-1440`.
- **Conversaciones**: `conv-1440/390`, `conv-hilo-390`, `conv-registrada-1440`, `conv-vacio-1440/390`, `conv-error-1440/390` y `conv-muchos-1440/390`.
- **Estados**: `vacio-1440/390`, `condiciones-vacio-1440`, `error-parcial-1440/390` y `muchos-1440/390`.
- **Foco**: `foco-casilla-1440`.

### Accesibilidad
- **axe** (wcag2a, wcag2aa, wcag21aa y best-practice): 0 violaciones en 1440 y 390, en desarrollo y en producción. En el hilo en celular faltaba el título principal; ahora hay uno solo para lectores de pantalla.
- **390 px**: el ancho es 390 en todas. Los únicos controles de menos de 44 px son "Saltar al contenido" (oculto hasta recibir el foco) y las casillas (18 px), que están dentro de una etiqueta de 48 px y de una fila que se clickea entera.
- **Teclado**: todos los controles tienen contorno visible y el orden sigue la lectura.

### Queda para revisar
- Lo que Tomi manda por fuera del panel no queda registrado. Esa conversación sigue en "Sin contestar" hasta que se mande otro mensaje desde la demo.

### Verificación
- **`npm run lint`**: 0 problemas.
- **`npm run typecheck`**: sin errores.
- **`npm test`**: 56 archivos y 473 tests, todos pasan.
- **`npm run build`**: compila y genera las 21 páginas (suma `/conversaciones`).
- **`next start`**: Aprobaciones y Conversaciones cargan con el build de producción. Sigue el aviso heredado de `Date.now()`.
- **`impeccable detect --json`** sobre los 8 archivos tocados: `[]`, sin hallazgos.

**Aprobación de la Etapa 9:** Tomi respondió "Sí, seguí" (2026-11-25).

## Etapa 10: Proyectos, Aprendizaje y Ajustes (2026-11-25)

### Proyectos (`proyectos/page.tsx`)
- **Encabezado**: cuántos proyectos hay y, si hay condiciones pendientes, el link "N condiciones por firmar" a Aprobaciones › Condiciones.
- **Total por moneda**: una cifra por moneda, sin mezclarlas y sin los cancelados. Debajo, cuánto está vendido (en curso, en revisión o entregado) y cuánto en propuesta. Los proyectos sin precio se cuentan aparte y no entran en el total.
- **Filtros por estado** con contador, en la URL (`?f=`).
- **Tabla**: proyecto y negocio, estado con su tono, precio y fecha. La fila entera lleva a la pestaña Propuesta del prospecto. Un cancelado muestra el precio tachado.
- Antes, un proyecto sin precio aparecía como "ARS 0". Ahora dice "Sin precio".
- **Estados**: vacío (con "Ir a Prospectos"), filtro vacío, error y más de 100 (aviso).

### Aprendizaje (`aprendizaje/page.tsx`)
- **Resumen**: el porcentaje de textos aprobados sin editar en las últimas 8 semanas, las reglas encendidas sobre el tope de 20 y un gráfico de columnas por semana (`WeekBars`). Las semanas sin textos quedan vacías, no en cero.
- **Pestañas** en la URL: "Correcciones sin revisar" y "Reglas". Abre en la primera si hay correcciones.
- **Antes y después**: cada corrección muestra, campo por campo, lo que escribió la IA y cómo quedó. Las palabras sacadas van tachadas en rojo y las nuevas, en verde. Si el texto se reescribió casi entero, se marca entero: marcar como iguales palabras sueltas como "en" o "la" confundía.
- **Convertir en regla**: el campo de la regla queda a la vista. Los ejemplos (ya cargados con el primer cambio) y el rubro van plegados en "Ejemplos y rubro".
- **Reglas con interruptor**: cada regla tiene un interruptor (`role="switch"`) nombrado por su texto. El orden queda fijo (la más nueva arriba, y por id si se crearon a la vez), así la fila no salta al apagarla.
- "Escribir una regla nueva", plegado, usa la misma acción `createLesson` sin corrección de origen.
- Con 20 reglas encendidas hay un solo aviso arriba y los botones de convertir quedan deshabilitados.
- Se muestran las 8 correcciones más nuevas con "Ver todas" (`?todas=1`), así la pantalla no se vuelve una lista interminable.
- **Estados**: sin correcciones, sin reglas, error en cada consulta y error parcial (si fallan las reglas, avisa que alguna corrección puede tener ya la suya).

### Ajustes (`ajustes/page.tsx`)
- **Envío de mensajes**: un interruptor con el estado grande ("Pausados" en naranja o "Activos"). Explica qué significa cada uno y lleva a Aprobaciones › Mandar. Muestra el último cambio, sacado de la auditoría ("los pausaste hoy 20:59").
- Si no se puede leer el ajuste, no se muestra el interruptor: se avisa que se trata como pausado.
- **Presupuesto de IA**: el gasto del mes contra el tope, con una barra (`role="meter"`) y una raya en el cierre estimado. Una frase dice qué pasa:
  - "Se llegó al tope: la IA no escribe ni diseña demos hasta el 1 dic".
  - "A este ritmo llegás al tope el …".
  - "A este ritmo cerrás el mes en …".
  - "Todavía no se usó la IA este mes".
- Abajo: cuánto queda, cuánto se gastó el mes pasado, cuándo vuelve a cero y el gasto por uso (textos, repaso de textos y diseño).
- El mes se cuenta en UTC, igual que el corte de `assertBudget`. Por eso "vuelve a cero" muestra el día en UTC (1 dic, no 30 nov).
- El tope no se edita desde el panel: no hay acción para eso y esta etapa no agrega acciones. La pantalla dice en qué columna se cambia.

### Piezas nuevas
- **`ActionSwitch`** (`src/components/dashboard/action-switch.tsx`): un interruptor para acciones de servidor que no devuelven nada (`setOutreachPaused` y `setLessonActive`, sin cambios).
  - Mientras corre, muestra el estado pedido. Después manda el que vuelve de la página: si no cambió, avisa "No se pudo cambiar. Probá de nuevo.".
  - El área es de 44 px, el foco visible y tiene contraste 3:1 apagado.
- **`WeekBars`** (`src/components/dashboard/week-bars.tsx`).
- **`src/lib/ui/projects.ts`** (6 tests): filtros, totales por moneda en centavos, conteo por estado y precio.
- **`src/lib/ui/learning.ts`** (7 tests): pestañas, `wordDiff` y `weekBars`. `MAX_ACTIVE_LESSONS` repite el tope de `actions.ts`, porque un archivo `"use server"` solo exporta funciones.
- **`src/lib/ui/settings.ts`** (5 tests): `aiBudget` (gasto del mes y del mes pasado, ritmo, cierre estimado, fecha de tope y gasto por uso) y `usd`.
- **`lesson-form.tsx`** reescrito con `FormField` y `SubmitButton`.
- Las acciones de servidor no cambiaron.

### Uso real (Supabase local, datos ficticios)
- **Datos de prueba**: `.impeccable/panel/fixture-etapa10.sql`, `fixture-etapa10-muchos.sql` y `fixture-etapa10-clean.sql`. Son 4 prospectos ficticios con 6 proyectos (ARS, USD, uno sin precio y uno cancelado), 8 correcciones, 3 reglas, el gasto de IA del mes y del anterior, y un evento de pausa.
  - La limpieza borra el evento de auditoría con `session_replication_role = replica`, porque `audit_events` es de solo agregar.
- **Proyectos**: los totales dieron ARS 1.350.000 (900.000 vendido y 450.000 en propuesta) y USD 2.000, con 1 sin precio. Lo verifiqué a mano contra los datos. "Entregado" filtró 1 y la fila llevó a `/leads/…?tab=propuesta`.
- **Convertir en regla**: vacío lo frena el navegador (campo obligatorio). Con texto se guardó con los ejemplos y el rubro, la corrección salió de la lista y el contador bajó.
- **Regla nueva**: se guardó y el formulario quedó vacío.
- **Interruptores de reglas**: apagué y encendí, en desarrollo y en producción, y la base cambió cada vez.
  - En producción apareció un error: dos reglas creadas en el mismo instante cambiaban de lugar entre cargas, y el segundo clic caía en otra. Se arregló ordenando también por id y se volvió a probar tres veces seguidas sobre la misma regla.
- **Envíos**: los activé (la base quedó en `outreach_paused = false` y apareció "los activaste hoy 20:59") y los volví a pausar.
- **Fallas del interruptor**: las simulé con una restricción temporal en la base, en las reglas y en los envíos. El interruptor volvió a su estado y mostró "No se pudo cambiar. Probá de nuevo.". Saqué las restricciones (0 quedan).
- **Muchos datos**: 156 proyectos (aviso de 100), 22 reglas más con 20 encendidas (aviso de tope y botones deshabilitados), 30 correcciones más (se ven 8 con "Ver todas") y el gasto pasado del tope (todo en naranja con la fecha en que vuelve a cero).
- **Errores**: los simulé pidiendo una columna que no existe, en proyectos, correcciones, reglas, ajuste y gasto. Ya los saqué (`rg simulado src` no encuentra nada).
- **Limpieza**: 0 prospectos ficticios, 0 proyectos, 0 reglas (también las 2 que escribí al probar), 0 correcciones y 0 gasto de IA. Los envíos quedaron pausados.

### Capturas (`.impeccable/panel/shots/etapa10/`)
- **Antes**: `antes-proyectos-1440/390`, `antes-aprendizaje-1440/390` y `antes-ajustes-1440/390`.
- **Pantallas**: `proyectos-1440/390`, `proyectos-filtro-1440`, `aprendizaje-1440/390`, `reglas-1440/390`, `correccion-llena-1440`, `ajustes-1440/390` y `ajustes-activos-1440`.
- **Muchos**: `muchos-proyectos-1440/390`, `muchos-correcciones-1440/390` (y `-arriba`), `muchos-reglas-1440/390` y `tope-1440/390`.
- **Vacío**: `proyectos-vacio-1440/390`, `aprendizaje-vacio-1440/390`, `correcciones-vacio-1440/390` y `ajustes-vacio-1440/390`.
- **Error**: `proyectos-error-1440/390`, `correcciones-error-1440/390`, `reglas-error-1440/390`, `ajustes-error-1440/390`, `ajustes-error-gasto-1440/390`, `regla-error-1440` y `ajustes-error-cambio-1440`.
- **Foco**: `foco-interruptor-1440`.

### Accesibilidad
- **axe** (wcag2a, wcag2aa, wcag21aa y best-practice): 0 violaciones en 1440 y 390, en desarrollo y en producción. Probé Proyectos, Proyectos filtrado, Aprendizaje (correcciones y reglas) y Ajustes.
- **390 px**: el ancho es 390 en todas. El único control de menos de 44 px es "Saltar al contenido", oculto hasta recibir el foco.
- **Teclado**: recorrí con Tab las cuatro pantallas.
  - El interruptor no mostraba el contorno de foco (faltaba `outline-solid`). Ya lo muestra.
  - El borde del interruptor apagado no llegaba a 3:1. Ahora es `ink-3`, con la perilla del mismo color.
  - El buscador y las filas siguen con el contorno en el contenedor, como en las etapas anteriores.
- Los desplegables ("Escribir una regla nueva" y "Ejemplos y rubro") perdían el triángulo por ser `flex`. Ahora tienen una flecha que gira (sin animación si se pide menos movimiento).

### Queda para revisar
- Al convertir una corrección en regla, la tarjeta desaparece y el foco vuelve al principio de la página. Un aviso "Regla guardada" requeriría que la acción devuelva algo distinto, y las acciones no se tocan en esta etapa.
- El tope de IA solo se cambia en la base. Si querés cambiarlo desde Ajustes, hace falta una acción nueva.

### Verificación
- **`npm run lint`**: 0 problemas.
- **`npm run typecheck`**: sin errores.
- **`npm test`**: 59 archivos y 491 tests, todos pasan.
- **`npm run build`**: compila y genera las 21 páginas.
- **`next start`**: las tres pantallas cargan con el build de producción. Sigue el aviso heredado de `Date.now()` al prerenderizar, ahora también listado en `/proyectos` (lo dispara el prefetch del menú, como en la Etapa 4).
- **`impeccable detect --json`** sobre los 9 archivos tocados: `[]`, sin hallazgos.

**Aprobación de la Etapa 10:** Tomi respondió "Sí, seguí" (2026-11-25).

## Etapa 11: crítica, pasada final y documento de diseño

### Crítica
- Crítica completa del panel con impeccable: **27/40**, con 3 P1 (`.impeccable/critique/2026-11-26T00-44-45Z__src-app-dashboard.md`).
- Tus respuestas: priorizar Hoy y las respuestas, alcance completo, solo lo que ya existe (sin acciones nuevas) y dejar compactos el embudo y "Prospectos nuevos" en Hoy.

### Cambios de la pasada
- **Hoy**: orden de grupos (Resuelto hoy antes de Para preparar), techo diario de envíos ("Mandados hoy 1 de 60", sugerido para WhatsApp a mano), filas de respuesta que llevan a Conversaciones, teclas j/k y Enter para ir al atril, link "Siguiente".
- **Respuestas coherentes**: una demo con una respuesta sin contestar muestra "Contestar la respuesta" (no "Esperar la respuesta"), la burbuja de lo que respondió queda arriba del borrador y de la firma, y el mensaje se llama "Respuesta" en Hoy, Aprobaciones y la demo. Una respuesta pedida a firma sale de "Para contestar": no se cuenta dos veces.
- **Tablas**: el encabezado queda fijo debajo del toldo desde 1024 px (antes compilaba a `top: 0` y quedaba tapado).
- Ajustes menores en Conversaciones, Aprobaciones ("Texto por revisar"), Prospectos, Demos, pestañas, stepper en celular, Ajustes y Métricas.

### Revisor nuevo
- Revisión con ojos nuevos, sin tocar datos: **31/40** (`.impeccable/panel/shots/etapa11/revisor/`). Los 3 P1 de la crítica quedaron resueltos o casi. Encontró un P1 nuevo, tres P2 y varios P3, que arreglé en una sola tanda:
  - **P1, el atril llamaba "primer mensaje" a una respuesta**: ahora dice "Mandar la respuesta a …" y "Firmar la respuesta para …".
  - **P2, conteos distintos (3 en Hoy, 4 en Conversaciones y el toldo)**: Hoy, el toldo y Conversaciones usan el mismo criterio (`toAnswer` en `src/lib/ui/nav.ts`). Quien ya tiene la respuesta pedida a firma o firmada no está "Para contestar". En Conversaciones aparece en "Todas" con su estado ("Respuesta esperando tu firma" o "Respuesta firmada, falta que salga") y una próxima acción que lleva a Aprobaciones. El aviso falso "en borrador o esperando firma" ya no está. El filtro y el contador del toldo dicen "Para contestar".
  - **P2, Publicar y Mandar con pesos distintos**: Publicar es amarillo en el atril, en la demo y en la ficha. Mandar es amarillo también en Aprobaciones › Mandar, igual que Firmar en Condiciones. La regla queda así en DESIGN.md: un amarillo por decisión, y en una lista de decisiones iguales, uno por fila.
  - **P2, miniaturas simbólicas**: el reflejo del vidrio ya no es un degradé: son dos franjas sólidas. Las filas siguen sin captura para las demos de plantilla, porque solo las páginas a medida tienen captura guardada. Las plantillas son ejemplos internos y todas las demos nuevas son a medida, así que con datos reales cada fila muestra su captura.
  - **P3, términos**: "Esperando tu firma" (antes "Esperando aprobación"), "Firmar la demo" (antes "Aprobar la demo"), "Sin diseño" en todas partes (antes también "Pendiente de diseño") y "Texto por revisar".
  - **P3, "11 decisiones" sin explicar**: Aprobaciones ahora dice "11 decisiones te esperan: 6 para firmar y 5 para publicar o mandar". El texto por revisar no entra en la cuenta.
  - **P3, "·" suelto en Hoy a 390**: en celular va un dato por línea, sin separadores.
  - **P3, desplegables de la demo a 390**: el título y su bajada van en dos líneas.
  - **Sin cambios**: los links dentro de una frase ("Reanudalos en Ajustes") quedan con su alto de texto. WCAG 2.5.8 exceptúa los links en línea.
- El atril y la fila de una respuesta llevan a lugares distintos a propósito: la fila abre la conversación y el botón "Redactar la respuesta" abre la demo, que es donde se redacta.

### Documento de diseño
- **`src/app/DESIGN.md`**: dirección "Vidriera de barrio", con colores, tonos de estado, tipografía, radios, espaciado y componentes en el encabezado, y las reglas Vinilo, Pale Tone, Marquesina, Tabular y Flat Storefront.
  - Tiene también los pasos de 13 px (datos), 15 px (título de bloque), 26 y 34 px (títulos en celular) y los colores de la persiana y de la selección, que el panel ya usaba.
- **`docs/DESIGN_SYSTEM.md`**: la sección Dashboard apunta a ese documento y resume las reglas que no se negocian.

### Verificación en navegador (datos ficticios)
- **Capturas** a 1440 y 390 de 13 rutas: `.impeccable/panel/shots/etapa11/pasada/`. Las de los arreglos están en `fix-revisor/` (`hoy-pilates-1440`, `hoy-publicar-1440`, `conv-1440`, `conv-pilates-1440`, `aprob-mandar-1440`, `hoy-390-vp` y `demo-nodesign-390`).
- **Flujos probados de punta a punta**:
  - pedir aprobación;
  - firmar en lote;
  - publicar desde el atril (barrido del vinilo, link una sola vez);
  - redactar una respuesta y pedir firma;
  - firmar el mensaje;
  - registrar una respuesta.
- **Producción** (`next start`): el toldo, Hoy y Conversaciones dicen "3 para contestar". El atril dice "Mandar la respuesta a …" y Aprobaciones muestra el desglose.
- **axe** (wcag2a, wcag2aa, wcag21aa y best-practice): 0 violaciones en las 13 rutas, y después de los arreglos en Hoy, el atril, Conversaciones, Aprobaciones › Mandar y Condiciones y Demos, a 1440 y 390. A 390 no hay scroll horizontal. Los únicos controles de menos de 44 px son "Saltar al contenido" (oculto hasta el foco) y la casilla de baja, cuyo label mide 44 px.
- **Teclado**: recorrí todas las pantallas con Tab. El buscador del toldo marca el foco con el borde amarillo, como en las etapas anteriores.
- **Datos de prueba en Hoy**: los fixtures tienen un hash de contenido falso, por eso publicar una demo de fixture ya firmada falla (Ferretería Don Aldo). No es un error del panel.

### Queda para revisar (fuera de alcance: hacen falta acciones nuevas)
- Marcar una respuesta como contestada sin mandar un mensaje desde el panel.
- Confirmar si un mensaje mandado salió de verdad ("¿salió?").
- Aviso de detect "surface brief huérfano": parece un falso positivo, porque el brief sigue en `src/app/.impeccable/surfaces/`.

### Limpieza
- Corrí los cinco `fixture-*-clean.sql`. Quedan 0 prospectos "Ficticio Hoy", 0 proyectos y 0 aprobaciones huérfanas.
- Borré lo que creé en esta etapa sobre datos que ya estaban: la respuesta registrada en Cabañas del Arroyo (vuelve a "Contactado") y los 8 eventos de auditoría de esta etapa.
- Los envíos siguen pausados.
- Los 4 prospectos ficticios que ya estaban de antes (Cabañas, Patitas, Lumbre y Bruma) siguen igual.

### Verificación
- **`npm run lint`**: 0 problemas.
- **`npm run typecheck`**: sin errores.
- **`npm test`**: 59 archivos y 505 tests, todos pasan. Hay tests nuevos de `toAnswer`, `ownReplies`, `unsentRows`, `buildThreads` con respuesta en firma y `decisionsSummary`.
- **`npm run build`**: compila y genera las 21 páginas.
- **`next start`**: las pantallas cargan con el build de producción. Sigue el aviso heredado de `Date.now()` al prerenderizar.
- **`impeccable detect --json`** sobre todo el panel (dashboard, login, componentes, `button.tsx` y `globals.css`), ya con DESIGN.md: `[]`, sin hallazgos.

**Aprobación de la Etapa 11:** Tomi respondió "Sí, aprobada" (2026-11-26). Con esta etapa se cierra el rediseño del panel.
