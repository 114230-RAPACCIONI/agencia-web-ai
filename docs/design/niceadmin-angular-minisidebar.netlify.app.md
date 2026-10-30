# Design Map

Fuente: https://niceadmin-angular-minisidebar.netlify.app/dashboards/dashboard1 (1 página, 1440×900). No medido: transiciones, `focus-visible`, `prefers-reduced-motion`.

## Spacing Scale
- Base 8px. Valores: 4, 8, 16, 24px.
- Gap de grilla y entre tarjetas: 24px.

## Font Hierarchy
- Familia única: Onest (+ Material Icons).
- 24px/600 valor KPI · 18px/600 título de tarjeta · 14px/400 cuerpo · 12px/500 badges · 11px/400 ejes.
- Pesos usados: 400, 500, 600 (sin 700).

## Color Palette
- Superficie `#FFFFFF` · fondo de página `#F5F5F5` (aprox.)
- Texto `#030E09` · secundario `#686E6B` (grises tintados hacia verde)
- Marca `#165A50` · acento lima `#C2FD75` · ámbar `#F6B51E` · rojo `#EF4444` · violeta `#8754EC`
- Chips y badges: color al 15% de alpha con texto en tono pleno.

## Image Ratios
- Tarjeta KPI 419×162 (2.6:1) · gráfico 862×421 (2:1) · dona 419×422 (1:1) · héroe 862×208 (4.1:1).

## Component Tokens
- Radios: 16px tarjetas · 12px botón · 10px inputs · 9999px píldoras.
- Sombra: `0 0 2px rgba(145,158,171,.3), 0 12px 24px -4px rgba(145,158,171,.12)`. Borde 0.
- Grilla: 12 columnas × 86.75px, gap 24px, contenido ~1354px. Filas 8+4, 8+4, 4+4+4.
- Rail lateral ~86px solo iconos · barra superior ~70px blanca, sin sombra.

---

# Taste DNA

### La paleta de marca es la paleta de los datos
- **Trigger**: Al elegir colores para barras, dona y barra de segmentos.
- **Decision**: Reusar verde oscuro, lima y ámbar de la marca en todos los gráficos, en lugar de una paleta categórica aparte.
- **Reason**: Quien mira el panel lee los gráficos y la marca como un solo sistema, y no tiene que aprender un código de color nuevo en cada widget.
- **Evidence**: barras `#165A50` + `#C2FD75`; dona verde/ámbar/lima; barra Key Insights con los mismos 3 colores.

### Una sola superficie saturada
- **Trigger**: Al decidir dónde cae la primera mirada en una pantalla de 12 tarjetas.
- **Decision**: Pintar solo la tarjeta de bienvenida en `#165A50` y dejar el resto blanco, en lugar de dar color a cada KPI.
- **Reason**: Con un único bloque oscuro, la vista tiene un punto de partida y el resto queda para leer cifras.
- **Evidence**: `#165A50` en 4.8% del área con fondo; `#FFFFFF` en 60.9%; la tarjeta héroe es la única sin sombra.

### Rail de iconos en lugar de menú con etiquetas
- **Trigger**: Al repartir 1440px entre navegación y contenido.
- **Decision**: Un rail de ~86px solo con iconos, en lugar de un sidebar de ~260px con texto.
- **Reason**: Con 20+ destinos, el menú con texto se come casi un cuarto del ancho; el costo es que hay que aprender los iconos.
- **Evidence**: rail ~86px; ~20 iconos sin etiqueta; contenido de ~1354px.

### Separación por sombra tintada, no por borde
- **Trigger**: Al separar tarjetas que contienen muchos números.
- **Decision**: Sombra de dos capas gris azulada y borde de 0px, en lugar de línea de 1px alrededor de cada tarjeta.
- **Reason**: Las líneas suman ruido donde ya hay ejes, leyendas y cifras; la sombra levanta la tarjeta sin dibujar otro trazo.
- **Evidence**: `border 0px`; `0 0 2px rgba(145,158,171,.3) + 0 12px 24px -4px rgba(145,158,171,.12)`; gap 24px entre tarjetas.
