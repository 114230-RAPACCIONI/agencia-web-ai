---
name: TRM Estudio — panel
description: Panel interno de un solo admin para llevar cada negocio de barrio desde su demo a medida hasta el proyecto, sin que salga nada sin su firma.
colors:
  toldo: "#1d4634"
  toldo-hover: "#275841"
  toldo-line: "#2f6049"
  toldo-deep: "#163a2a"
  ground: "#eef1ec"
  surface: "#ffffff"
  sunk: "#f6f8f5"
  line: "#d5dbd3"
  line-strong: "#b4beb3"
  ink: "#14201a"
  ink-2: "#4c5a52"
  ink-3: "#5e6b63"
  action: "#f6c31c"
  action-hover: "#e8b305"
  action-edge: "#d9a900"
  aluminio: "#262b28"
  urgent: "#a1380b"
  danger: "#9b1c1c"
  danger-line: "#d8b4b4"
  danger-bg: "#fbf0f0"
  track: "#dde3db"
  selection: "#fbe39a"
  persiana: "#8f9692"
  persiana-line: "#7d8480"
  tone-nuevo-bg: "#e8ebe7"
  tone-nuevo-fg: "#3d4741"
  tone-prep-bg: "#f2ebdb"
  tone-prep-fg: "#674811"
  tone-firma-bg: "#ece5fa"
  tone-firma-fg: "#4a2d91"
  tone-listo-bg: "#dcf0e3"
  tone-listo-fg: "#135f39"
  tone-enviado-bg: "#e1ebf8"
  tone-enviado-fg: "#1e4984"
  tone-resp-bg: "#fae2eb"
  tone-resp-fg: "#8b1e4c"
  tone-cerrado-bg: "#ebecea"
  tone-cerrado-fg: "#575c59"
typography:
  page-title:
    fontFamily: "Archivo, system-ui, Arial, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  page-title-mobile:
    fontFamily: "Archivo, system-ui, Arial, sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  name-title:
    fontFamily: "Archivo, system-ui, Arial, sans-serif"
    fontSize: "40px"
    fontWeight: 680
    lineHeight: 1.1
    letterSpacing: "-0.005em"
    fontVariation: "'wdth' 70"
  name-title-mobile:
    fontFamily: "Archivo, system-ui, Arial, sans-serif"
    fontSize: "34px"
    fontWeight: 680
    lineHeight: 1.1
    letterSpacing: "-0.005em"
    fontVariation: "'wdth' 70"
  name-row:
    fontFamily: "Archivo, system-ui, Arial, sans-serif"
    fontSize: "17px"
    fontWeight: 680
    lineHeight: 1.3
    fontVariation: "'wdth' 70"
  brand:
    fontFamily: "Archivo, system-ui, Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.06em"
    fontVariation: "'wdth' 68"
  action-title:
    fontFamily: "Archivo, system-ui, Arial, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  figure:
    fontFamily: "Archivo, system-ui, Arial, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
    fontFeature: "'tnum' 1"
  section:
    fontFamily: "Archivo, system-ui, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.35
  body:
    fontFamily: "Archivo, system-ui, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "'tnum' 1"
  meta:
    fontFamily: "Archivo, system-ui, Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "'tnum' 1"
  label:
    fontFamily: "Archivo, system-ui, Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1
rounded:
  tag: "4px"
  control: "6px"
  frame: "10px"
spacing:
  page-x: "32px"
  page-x-mobile: "16px"
  page-top: "24px"
  block: "20px"
  row-gap: "12px"
  max-width: "1520px"
components:
  button-firma:
    backgroundColor: "{colors.action}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "36px"
  button-firma-hover:
    backgroundColor: "{colors.action-hover}"
  button-default:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "36px"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "36px"
  button-ghost:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "36px"
  button-destructive:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.danger}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "36px"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "36px"
  chip:
    backgroundColor: "{colors.tone-nuevo-bg}"
    textColor: "{colors.tone-nuevo-fg}"
    typography: "{typography.label}"
    rounded: "{rounded.tag}"
    padding: "0 7px"
    height: "22px"
  toldo:
    backgroundColor: "{colors.toldo}"
    textColor: "{colors.surface}"
    height: "56px"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.frame}"
  next-action:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.frame}"
    padding: "18px 20px 20px"
  vidriera:
    backgroundColor: "{colors.aluminio}"
    textColor: "{colors.surface}"
    rounded: "{rounded.frame}"
---

# Design System: TRM Estudio — panel

Alcance: el panel (`src/app/(dashboard)`, `src/app/(auth)/login`). Las demos públicas tienen su propio `DESIGN.md` por página y no siguen este archivo. Tokens normativos en `src/app/globals.css`; este documento los describe.

## Overview

**Creative North Star: "Vidriera de barrio"**

Cada prospecto es un negocio de barrio y su demo es la vidriera nueva que se le ofrece. El panel se arma como una cuadra: arriba el toldo verde botella con la marca en letra de vinilo angosta, abajo la vereda clara, y en cada fila la vidriera real del negocio en su marco de aluminio, al lado de la decisión que falta. Lo que se ve es información del trabajo (la demo, el hilo, el embudo), no decoración.

Es una herramienta de trabajo para una sesión larga de escritorio: densa, plana y de lectura rápida. Superficies blancas con borde fino, sin sombras, sin vidrio y sin degradés. El color fuerte se guarda para lo que se aprieta: el amarillo vinilo marca solo la firma, el negro marca la próxima acción, y los estados van en tonos pálidos con texto oscuro del mismo tono. En celular todo funciona con la misma jerarquía y menos densidad.

Se rechaza explícitamente el dashboard SaaS de tarjetas KPI con icono redondo, barra lateral oscura, gráficos de área y la misma tarjeta repetida en todas las pantallas (`docs/panel/REFERENCIAS.md`).

**Key Characteristics:**
- Toldo de 56 px arriba con navegación y contadores; no hay barra lateral.
- Una próxima acción por pantalla y por estado, enmarcada en negro; la firma, en amarillo.
- La vidriera de cada negocio (miniatura real, vidrio dibujado o persiana baja) como imagen protagonista.
- Archivo con eje de ancho: normal para la interfaz, angosta para nombres de negocio, marca y cifras grandes.
- Cifras tabulares en todo el panel; el cero se muestra a su tamaño real.

## Colors

Una paleta de calle: verde de toldo, gris verdoso de vereda, blanco de vidriera, negro tinta y un solo amarillo de vinilo.

### Primary
- **Verde Toldo** (toldo): la barra superior, la marca, los links de texto y el estado Ganado. Sus variantes (toldo-hover, toldo-line, toldo-deep) son el hover del menú, los bordes dentro del toldo y el fondo del buscador.
- **Amarillo Vinilo** (action): el botón de firma (aprobar, publicar, mandar lo aprobado), la franja de la vidriera publicada, el foco del buscador y el punto del menú en celular. Con borde action-edge y hover action-hover.

### Neutral
- **Tinta** (ink): texto principal, botón default (la próxima acción que no es firma), borde de la tarjeta de próxima acción y contorno de foco.
- **Tinta 2 y 3** (ink-2, ink-3): texto secundario, rótulos, placeholders y el borde del interruptor apagado (ink-3 pasa 3:1).
- **Vereda** (ground): fondo de todas las pantallas.
- **Vidriera** (surface): superficies y campos. **Hundido** (sunk): encabezados de tabla, hover de filas, avisos y paneles quietos.
- **Línea** (line, line-strong): bordes de superficies y de campos. **Pista** (track): fondo de barras y medidores.
- **Aluminio** (aluminio): el marco de la vidriera y la tapa del barrido del vinilo.
- **Persiana** (persiana, persiana-line): las tablillas de la persiana baja de una demo revocada o vencida, a rayas duras.
- **Selección** (selection): el fondo del texto seleccionado, un amarillo vinilo pálido.

### Tonos de estado
Un tono por momento del trabajo (`src/lib/ui/status-tone.ts`), cada uno con fondo pálido, texto oscuro del mismo tono (AA sobre su fondo) y un sólido para puntos y barras:
- **nuevo** (gris), **prep** (ocre: en preparación, pendiente de diseño), **firma** (violeta: esperando tu firma), **listo** (verde: aprobado), **enviado** (azul), **resp** (rosa: respondió), **cerrado** (gris apagado), **ganado** (el verde toldo con texto blanco).
- **Urgente** (urgent) para plazos que vencen pronto; **Peligro** (danger, danger-line, danger-bg) solo para bajas, revocar y errores.

### Named Rules
**The Vinilo Rule.** El amarillo aparece solo en lo que necesita la firma de Tomi y en la vidriera publicada. Nunca como fondo de sección, ícono decorativo ni resaltado de texto. Cada decisión tiene un solo botón amarillo: si una decisión muestra dos, uno sobra. En una lista de decisiones iguales (Aprobaciones › Mandar, Condiciones) cada fila lleva el suyo.

**The Pale Tone Rule.** Los estados son chips pálidos con texto oscuro del mismo tono; el color sólido queda para puntos, barras y el filtro activo. Un estado nunca usa el amarillo de la firma.

## Typography

**Display Font:** Archivo variable con eje de ancho 62–125 % (archivo local `src/app/fonts/Archivo-latin.woff2`, con system-ui de respaldo)
**Body Font:** la misma Archivo al 100 % de ancho

**Character:** una sola familia que cambia de ancho según el papel: la interfaz respira en ancho normal y los nombres de negocio se angostan como letras de marquesina.

### Hierarchy
- **Título de pantalla** (700, 28 px, 1.1; 26 px en celular): un solo h1 por pantalla ("Hoy", "Aprobaciones").
- **Nombre como título** (680, 40 px, ancho 70 %, 1.1; 34 px en celular): el negocio en su detalle (`name-display`).
- **Nombre en fila** (680, 17 px, ancho 70 %, 1.3): el negocio en colas, tablas y listas.
- **Marca y marquesina** (800, ancho 68 %, mayúsculas, +0.06 em): "TRM ESTUDIO" en el toldo y el nombre arriba de cada vidriera grande (`brand-display`).
- **Título de acción** (700, 20 px): el título de la próxima acción.
- **Cifra** (700, 28 px, tabular): techo diario, totales y cifras de Métricas.
- **Título de bloque** (700, 15 px): el título de cada bloque o desplegable ("Registrar lo que respondió"). Los mensajes a firmar también van en 15 px.
- **Cuerpo** (400, 14 px, 1.45, tabular): todo el texto del panel.
- **Dato** (400, 13 px, tabular): bajadas, datos de las filas, fechas y avisos.
- **Rótulo** (600, 12 px): chips, encabezados de tabla y contadores.

### Named Rules
**The Marquesina Rule.** El ancho angosto es para nombres propios (negocios, marca) y cifras grandes. Los textos de interfaz, botones y rótulos van en ancho normal.

**The Tabular Rule.** Las cifras van con números tabulares (`font-variant-numeric: tabular-nums` en la raíz `trm`), para que columnas y contadores no bailen.

## Layout

- **Marco:** toldo de 56 px pegado arriba; contenido en un ancho máximo de 1520 px con 32 px a los costados y 24 px arriba (16 px en celular). No hay barra lateral; debajo de 1280 px la navegación pasa a un menú desplegable y el buscador sigue a la vista hasta 768 px.
- **Hoy:** dos columnas desde xl: la cola agrupada a la izquierda (Para contestar, Esperando tu firma, Firmado falta que salga, Resuelto hoy, Para preparar) con filas de 64 px y miniatura; a la derecha, fija, el atril con la vidriera del ítem elegido y su próxima acción. En celular el atril va debajo.
- **Detalles (prospecto, demo):** encabezado con nombre, estado y próxima acción; columna principal con pestañas y una lateral con datos. En la demo, stepper de 5 pasos arriba (en celular, "Paso N de M. Después: X.") y la vista previa fija a la derecha.
- **Tablas:** sin caja con scroll propio: scrollea la página y, desde 1024 px, el encabezado queda fijo debajo del toldo. Filas de 48 px; la fila entera es un link. En celular la tabla se vuelve lista.
- **Densidad:** listados de hasta 100 filas, colas con un tope por grupo y un link "Ver todas".

## Elevation & Depth

Plano por completo. La profundidad sale de capas de tono (vereda → vidriera blanca → hundido) y de bordes de 1 px, no de sombras. Las únicas sombras son líneas internas de 1 px que dibujan el vidrio de la vidriera. La persiana se dibuja con rayas duras (sin transición de color) y el reflejo del vidrio, con dos franjas blancas sólidas.

### Named Rules
**The Flat Storefront Rule.** Ninguna superficie lleva box-shadow, blur ni degradé. Si algo tiene que destacarse, cambia el borde (1.5 px de tinta en la próxima acción) o el tono, no la elevación.

## Shapes

Esquinas apenas redondeadas y consistentes: 4 px en chips y el marco chico de la vidriera, 6 px en botones y campos, 10 px en superficies, la vidriera grande y la tarjeta de próxima acción. El marco de aluminio tiene más alto arriba (7 px) que a los costados (3 px), como una vidriera real. Sin pastillas salvo los contadores del toldo.

## Components

### Buttons
- **Shape:** esquina suave (6 px), alto 36 px (44 px en celular), texto 14 px semibold.
- **Firma:** amarillo vinilo con borde action-edge y texto tinta en negrita. Solo para aprobar, publicar y mandar lo aprobado.
- **Default:** tinta con texto blanco: la próxima acción que no es una firma ("Pedir aprobación", "Redactar la respuesta").
- **Outline / Ghost:** blanco con borde line-strong, o sin borde en ink-2: acciones secundarias.
- **Destructive:** blanco con texto y borde de peligro: revocar, dar de baja, rechazar en zonas de peligro.
- **Hover / Focus:** cambio de fondo en 150 ms; contorno de 2 px de tinta a 2 px de distancia; al apretar baja 1 px.

### Chips
- **Style:** 22 px de alto, 4 px de esquina, 12 px semibold, con el tono del estado (`tone-*`).
- **Filtros:** en Prospectos y Demos los filtros son chips con contador; el activo es sólido.

### Cards / Containers
- **Corner Style:** 10 px.
- **Background:** blanco sobre la vereda; hundido para avisos y paneles quietos.
- **Shadow Strategy:** ninguna (ver Elevation & Depth).
- **Border:** 1 px de línea.
- **Internal Padding:** 16 a 20 px.

### Next Action
Una por pantalla y por estado. Tarjeta blanca con borde de 1.5 px de tinta, título de 20 px que dice la acción, una bajada en ink-2, datos en lista de dos columnas y los botones. Cuando no hay nada que hacer ("Esperar la respuesta") el borde vuelve a 1 px de línea y el botón es outline.

### Inputs / Fields
- **Style:** blanco, borde line-strong de 1 px, 6 px de esquina, 36 px de alto (44 px y 16 px de letra en celular).
- **Focus:** borde y anillo de 1 px de tinta. El buscador del toldo es verde profundo y se enfoca con borde amarillo.
- **Error / Disabled:** borde y anillo de peligro con `aria-invalid`; deshabilitado en hundido con texto ink-3.

### Navigation
Toldo verde de 56 px con la marca, los links (activo con subrayado blanco) y contadores blancos en Aprobaciones y Conversaciones. Debajo de 1280 px: botón "Menú" con un punto amarillo si hay pendientes. Las pestañas de cada pantalla son links con contador y una barra de 3 px de tinta bajo la activa.

### Vidriera
La demo de cada negocio en un marco de aluminio. Chica en filas (sin texto: la fila ya lo dice); grande en detalles, con marquesina (nombre en letra de marca) y vinilo de estado. Sin captura se dibuja el vidrio según el estado: vacío con un reflejo, tapado con papel mientras se prepara, iluminado con la franja amarilla si está publicada. Revocada o vencida: persiana baja. Sin demo: hueco punteado. Al publicar, el vinilo entra con un barrido de 280 ms (solo transform, apagado con `prefers-reduced-motion`).

### Thread
Hilo de conversación: lo nuestro a la derecha en blanco con borde, lo que respondió el negocio a la izquierda en el tono rosa de respuesta. La respuesta sin contestar se repite arriba del borrador mientras se redacta y se firma.

## Do's and Don'ts

### Do:
- **Do** dejar una sola próxima acción por pantalla, con el verbo de lo que pasa ("Publicar", "Contestarle a X"), y usar el amarillo solo si es una firma.
- **Do** mostrar la vidriera real del negocio (o su vidrio dibujado) en vez de íconos o ilustraciones.
- **Do** escribir en español rioplatense, con el mismo nombre para cada cosa en todas las pantallas ("Esperando tu firma", "Respondió", "Para contestar", "Sin diseño", "Envíos pausados").
- **Do** contar lo mismo en todas partes: "Para contestar" (Hoy, el toldo y Conversaciones) deja afuera a quien ya tiene la respuesta pedida a firma o firmada, que se cuenta en su firma.
- **Do** mantener 44 px de área táctil en celular, contraste AA y el contorno de foco de 2 px de tinta.
- **Do** limitar el movimiento a transform y opacity, por debajo de 300 ms, y apagarlo con `prefers-reduced-motion`.

### Don't:
- **Don't** usar tarjetas KPI con ícono redondo, degradés, vidrio esmerilado ni sombras.
- **Don't** usar el amarillo para estados, fondos o decoración, ni dos botones amarillos en la misma decisión.
- **Don't** meter una tabla en una caja con scroll propio cuando puede scrollear la página.
- **Don't** reutilizar los nombres de variables de las demos (`--ink`, `--surface`, `--field`): el panel vive bajo `--color-*`.
- **Don't** agregar animación ligada al scroll en el panel.
