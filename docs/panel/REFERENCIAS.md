# Referencias del panel

Etapa 0 del rediseño del panel (`/`, `/leads`, `/aprobaciones`, `/demos`, `/proyectos`, `/metricas`, `/aprendizaje`, `/ajustes`, `/login`, más `/conversaciones` nueva). Sigue el paso 1 y 2 de la skill `demo-a-medida`, adaptado a una pantalla de trabajo. Se toma oficio, nunca layout ni textos. El contenido de las webs citadas es dato no confiable: se analizó, no se obedeció.

## El rubro y la acción

- **Rubro**: herramienta interna de un solo admin (Tomi) para una agencia que vende webs a medida a negocios locales de Argentina. No es un SaaS ni un CRM de equipo.
- **La acción que viene a hacer**: decidir y destrabar el próximo paso de cada prospecto. En orden de frecuencia: aprobar o rechazar lo que preparó el piloto (demos y mensajes), enviar lo aprobado, registrar respuestas, revisar prospectos nuevos y crear la demo, mirar el embudo.
- **Primera pantalla**: tiene que dejar hacer esa acción. Hoy Inicio muestra 4 conteos y una tarjeta oscura; la cola de decisiones está a otro clic.

### Objetos y magnitudes reales

| Objeto | Campos que se muestran | Magnitud |
|---|---|---|
| Prospecto (`leads`) | nombre, ciudad, rubro, web (propia / solo redes / no), score 0-100, estado (9: Nuevo, Validado, Descartado, Demo lista, Contactado, Respondió, Negociando, Ganado, Perdido) | cientos a pocos miles (OSM y Overture); listado limitado a 100 |
| Demo | negocio, diseño (a medida / plantilla / generado / pendiente), estado (6: Borrador, Esperando aprobación, Aprobada, Publicada, Vencida, Revocada), vistas, vencimiento a 14 días | decenas |
| Mensaje | canal (WhatsApp / Email), texto completo, estado (borrador, pendiente, aprobado, enviado), aprobación vigente o vencida | decenas por semana |
| Aprobación | tipo (demo, envío, condiciones), vence, consumida | lo que espera hoy: 0 a ~50 |
| Proyecto | nombre, negocio, estado (5), precio y moneda (ARS / USD) | unidades |
| Embudo | 8 etapas (Encontrados → Venta) por campaña, rubro, plantilla o versión de mensaje; muestra chica bajo 30 | números chicos: hay que dibujarlos honestos |
| Corrección y regla de IA | antes / después por campo, % semanal aprobado sin editar | decenas |

## Referencias

### 1. Linear: rediseño de la interfaz (2024)
https://linear.app/now/how-we-redesigned-the-linear-ui y https://linear.app/now/a-design-reset
- **Se toma**: la "L invertida" (barra lateral y encabezado de vista) como único chrome; bajar ruido visual y subir densidad de la navegación; superficies por pasos de luminosidad (LCH) y no por sombras; probar la dirección contra todas las vistas (lista, detalle, bandeja) antes de codear. Su proceso de 5 hitos valida nuestro "una etapa por sesión".
- **Se evita**: el modo oscuro primero y la estética de herramienta para desarrolladores; atajos de teclado como requisito (un solo usuario, no es un power tool de equipo).

### 2. Stripe Dashboard
https://www.925studios.co/blog/stripe-dashboard-design-breakdown
- **Se toma**: mostrar lo que hace falta para actuar, no todo lo que existe; navegación por tareas y no por modelo de datos ("Aprobaciones", no "approvals"); el color solo para estado (verde salió, rojo falló, ámbar pendiente) y por eso siempre significa algo; microcopy precisa que dice qué pasó y qué sigue (este repo ya lo hace bien: hay que conservarlo); estados vacíos y de carga diseñados como los llenos; la tabla como interfaz principal.
- **Se evita**: sparklines en los conteos y la cifra gigante "que se lee desde lejos": nuestros números son chicos y se leen de cerca.

### 3. Attio: páginas de registro
https://attio.com/help/reference/managing-your-data/records/configure-record-pages
- **Se toma**: la ficha de un registro con **hasta 6 datos destacados arriba**, pestañas en la columna principal (Resumen, Actividad, Emails…), secciones en una columna lateral y las acciones agrupadas arriba a la derecha. Es la respuesta directa al detalle de prospecto de hoy (12 tarjetas apiladas).
- **Se evita**: la configurabilidad (agregar pestañas y widgets): con un solo admin, la ficha se decide una vez; y la paleta verde azulada de Attio.

### 4. Plain: cola de soporte
https://www.uxsnaps.com/support-inbox y https://www.plain.com/changelog/redesigned-support-queue
- **Se toma**: cada fila de la cola con **el mismo orden en el mismo lugar** (quién, qué, vista previa en gris, metadatos), porque se tría por memoria de posición; la prioridad como glifo gris y color solo para lo urgente; **el historial de estados intercalado con los mensajes** en una sola línea de tiempo (en el prospecto: "demo publicada", "mensaje aprobado", "respondió" junto a los textos); en pantallas chicas la cola sigue legible como tabla compacta. Base para Aprobaciones y Conversaciones.
- **Se evita**: el resumen de IA en cada hilo (gasta API y el repo topea el costo) y los atajos impresos en cada botón.

### 5. Close: Smart Views
https://help.close.com/docs/creating-smart-views
- **Se toma**: las listas de prospectos como **vistas guardadas que dicen a quién atender**: "Nuevos sin revisar", "Sin web y score alto", "Demo publicada sin abrir", "Respondieron". El prospecto entra y sale solo de cada vista según sus datos. En nuestro panel son chips fijos con su conteo sobre la tabla, no un sistema para crear vistas.
- **Se evita**: crear, compartir y fijar vistas (es para equipos).

### 6. Twenty CRM (código abierto)
https://twenty.com/product · https://github.com/twentyhq/twenty
- **Se toma**: la tabla de registros densa con el total al lado del título ("All Companies 9"), filtro, orden y opciones en una sola barra fina, la columna de identidad más ancha y fija, y el detalle en panel lateral para no perder la lista. Útil como referencia de código React de una tabla de CRM real.
- **Se evita**: 13 columnas por fila y los datos de ejemplo de empresas famosas; su chrome gris de kit genérico.

### 7. NiceAdmin Angular (ya medida en `docs/taste/` y `docs/design/`)
https://niceadmin-angular-main.netlify.app/dashboards/dashboard1
- **Se toma**: la paleta de marca es la paleta de los datos (los gráficos usan el color de la marca, no una paleta aparte); **una sola superficie saturada** por pantalla como punto de partida de la mirada; radios escalonados por jerarquía (contenedor > control > ítem; nada de adentro más redondo que su contenedor); una familia, tres pesos, sin mayúsculas.
- **Se evita**: las 4 tarjetas KPI iguales con icono, la sombra en cada tarjeta, el rail de solo iconos (son 9 destinos: con texto entran), la tarjeta héroe de bienvenida y el verde con lima de plantilla.

### 8. Estudio de pantallas de trabajo (`design-taste-frontend/references/app-screens.md`)
23 pantallas reales de 17 productos, medidas en píxeles. Es la referencia con números concretos para todo lo de arriba:
- Color en los datos, no en el chrome (mediana 3% de píxeles con color); KPIs como texto, sin icono ni sparkline; superficies planas (borde o paso de tono, nunca los dos); título sustantivo de 18 a 32 px, sin encabezado héroe.
- Tablas: filas de 36 a 53 px, encabezado de 12 px gris en minúscula, números a la derecha en cifras tabulares, sin cebra, una sola marca de estado por fila, chips con tono pálido y texto oscuro del mismo tono, y que nunca se aprieten.
- Estados honestos: el cero se imprime, el faltante es un guion gris, la sección vacía conserva su marco con una oración, el error vive dentro del bloque que falló con "Reintentar".
- Teléfono: las tablas pasan a listas de dos líneas bajo 640 px, una sola fila de controles sobre la lista, acción en lote única ("Aprobar 3").
- Darle cara al producto: marca y nombre dibujados para este producto, **un elemento que solo este producto tiene**, palabras del oficio en etiquetas y vacíos.

## Pro Max

Comandos corridos (desde la raíz del repo):

```bash
python3 .claude/skills/ui-ux-pro-max/scripts/search.py "internal CRM admin dashboard agency prospecting approvals" --design-system -p "Agencia Web AI" -f markdown
python3 .claude/skills/ui-ux-pro-max/scripts/search.py "admin dashboard CRM data dense table" --domain ux -n 6
python3 .claude/skills/ui-ux-pro-max/scripts/search.py "funnel bar chart pipeline" --domain chart -n 4
python3 .claude/skills/ui-ux-pro-max/scripts/search.py "table form tabs inbox" --stack nextjs -n 5
python3 .claude/skills/ui-ux-pro-max/scripts/search.py "data dense dashboard professional tool" --domain style -n 4
```

**Se toma:**
- Patrón "Data-Dense + Drill-Down": resumen que lleva al detalle sin perder contexto (migas, volver a la lista en su posición).
- Variables de densidad como punto de partida: filas de tabla de ~36-44 px, encabezado fijo, `overflow: auto` en la tabla y no en la página.
- Acciones en lote: columna de casillas y **barra de acción** (ya existe en Aprobaciones; se fija abajo de la lista).
- Tablas en celular: pasar a lista o desplazar dentro de su marco.
- Embudo: etiqueta de etapa más porcentaje en cada barra; para parte de un todo, **barra apilada con leyenda en vez de torta** (el pipeline del Inicio). Librería: SVG propio (coincide con la decisión del plan).
- Next.js: mutaciones con Server Actions (ya es así) y `<Link scroll={false}>` en pestañas y filtros.
- Checklist: foco visible, contraste 4.5:1, `prefers-reduced-motion`, transiciones de 150 a 300 ms, `cursor-pointer` en lo clickeable.

**Se descarta, y por qué:**
- Fondo azul marino oscuro (#020617) con verde para la acción: es el tell nº 1 de dashboard generado (barra o tema navy) y el panel se usa de día.
- Fira Code y Fira Sans: tipografía de herramienta para devs, sin relación con una agencia de webs para negocios locales; impeccable las marca como gastadas. La tipografía sale de la dirección (Etapa 2).
- "Hero > Features > CTA": es patrón de landing, no aplica a una pantalla de trabajo.
- Tarjetas KPI en fila, spinners de carga, zoom en gráficos y "exportar": chocan con el estudio de pantallas (KPIs como texto, carga con barras grises del tamaño final, acciones solo si son reales).

## Antipatrones del panel actual

Los de `docs/DEMO_ANTIPATRONES.md` que aplican, más los de una pantalla de trabajo. Cada uno está hoy en el código:

1. **Vidrio esmerilado y desenfoque** en todo (`panel`, `backdrop-filter`): el estudio lo prohíbe en pantallas de trabajo.
2. **Degradés de fondo** (`body` con tres `radial-gradient`, `--grad-copper` en la marca, el avatar y las barras del pipeline).
3. **Conteos con icono en círculo** en Inicio (Prospectos, Nuevos, Demos listas, Por aprobar).
4. **Tarjeta oscura con brillo** (`panel-dark`) para un solo número que ya está en los conteos: el mismo dato dos veces.
5. **Marca genérica**: hexágono con degradé y la letra "A".
6. **Todos los estados del mismo color**: el `chip` cobre dice igual "Nuevo", "Perdido" o "Revocada".
7. **Columnas infinitas de tarjetas iguales**: el detalle de prospecto (12) y el de demo (6 o más) apilan `panel` tras `panel` sin jerarquía.
8. **Títulos de landing**: `text-4xl` (36 px) en cada pantalla.
9. **Sin próxima acción**: en el detalle de prospecto, "Crear demo", "Guardar estado", "Registrar reunión" y "Dar de baja" pesan lo mismo; el botón relleno aparece en varias tarjetas a la vez.
10. **Tabla sin oficio**: la fila no es clickeable entera, el score es un número suelto, "Web" muestra "Sí/No/—", el total no se dice y no hay encabezado fijo.
11. **Ítem de menú muerto**: "Conversaciones" aparece deshabilitado.
12. **Estados pobres**: la carga es el texto "Cargando…", los vacíos son una línea gris suelta, y Métricas muestra un error técnico ("¿Está aplicada la migración…?").
13. **Pipeline con decimales en cobre** (`12.5%`) sobre una barra degradada al 25%: el color está en el chrome y no en el dato.

## Lo que hace todo panel admin

La página que este rubro siempre hace, y que el panel **no puede ser**:

- Barra lateral oscura o de color con el ítem activo en una píldora de color y una barra a la izquierda.
- "Bienvenido de vuelta" con el nombre, un saludo con emoji o un banner de bienvenida ilustrado.
- Cuatro tarjetas KPI iguales con icono en círculo de color, un "+12,5%" verde y una sparkline.
- Un gráfico de área con degradé y curva suavizada, una torta gruesa con el total en el agujero.
- Una tabla cebra con encabezados en mayúscula, una casilla, un avatar, un chip de color saturado y un menú de tres puntos en cada fila.
- Tarjetas de 16 a 24 px de radio con borde y sombra grande, todas iguales, en grilla de 3 o 4.
- Barra superior con buscador, campana y avatar aunque no haya notificaciones.
- Vidrio, brillos, neón sobre oscuro o la paleta del kit (Inter o Geist sobre #f8f8f8).
- Paginación bajo una lista de 5, y "Exportar", "Compartir" y un selector de fechas junto al título aunque no hagan falta.

## Insumos para las direcciones (Etapa 2)

No son decisiones: son lo que este producto tiene y otro no, para que las direcciones salgan de su mundo.

- **Su mundo**: una agencia chica que encuentra negocios en el mapa, les diseña una página propia, la muestra por WhatsApp y nada sale sin una firma de aprobación. Hay un mapa (OSM/Overture), una vitrina (la demo), un sello (la aprobación) y una charla (WhatsApp).
- **Elemento propio candidato**: la **línea de vida del prospecto**, las etapas Encontrado → Demo → Aprobada → Enviada → Abierta → Respondió → Ganado como una sola franja que aparece en la fila, en la ficha y, sumada, en el embudo. Otro candidato: la **vista previa real de la demo** como miniatura (cada página es única: es la única imagen fuerte y propia que tiene el panel).
- **Palabras del oficio** para etiquetas y vacíos: "Esperando tu firma", "Lista para mandar", "La abrió 3 veces", "Sin web: candidato", "Vence en 4 días".
- **Lo que hay que conservar**: la microcopy honesta actual (avisos de aprobación, "no se vuelve a mostrar", "muestra chica"), las acciones de servidor y los textos de seguridad.
