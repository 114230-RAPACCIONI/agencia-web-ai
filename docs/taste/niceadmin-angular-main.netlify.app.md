# NiceAdmin Angular (dashboard1) — Design Map + Taste DNA

Fuente: https://niceadmin-angular-main.netlify.app/dashboards/dashboard1 (1 página, 1440×900).
Caveat: la captura de pantalla dio timeout (3 intentos); todo sale del DOM/computed styles. Valores = medidos, no estimados.

## Design Map

### Color
| Token | Valor | Uso |
|---|---|---|
| primary | `#165a50` | item activo del menú, card hero, botones, chips, focus |
| primary-tint | `rgba(22,90,80,.15)` | hover/focus checkbox, chips |
| page bg (`--mat-sys-background`) | `#F5F5F5` | fondo de toda la app |
| surface | `#ffffff` | cards, tabla, header (59% del área pintada) |
| text | `#030E09` | texto principal, títulos, iconos |
| text table | `#1A1B1F` | th/td |
| text muted | `#686E6B` | subtítulos de card |
| border | `#E5E6E6` | bordes 1px, divisor de th, radios sin marcar |
| success | `#70C748` (tint `rgba(147,217,115,.15)`) | delta positivo |
| error | `#EF4444` (tint `rgba(239,68,68,.15)`) | delta negativo, badge |
| info | `#8754EC` (tint `rgba(135,84,236,.15)`) | acento 3 |
| warning | `#F6B51E` (tint `rgba(246,181,30,.15)`) | acento 4 |
| lime accent | `#C2FD75` | trazo/acento de charts sobre primary |

### Tipografía
- Familia única: **Onest** (`--font-body: Onest, sans-serif`). Iconos: Material Icons.
- Pesos: 400 (cuerpo, 139 usos), 500 (nav, th, chips), 600 (títulos).
- Escala usada: 10 / 11 / 12 / 14 / 16 / 18 / 20 / 24 px.
- h4 24/32 w600 · h5 18/28 w600 · h6 14/20 w600 · card title 1.125rem/1.6rem w600 · subtítulo card 14px w500 `#686E6B` · nav 16px w500 · th 14px w500 · td 14px w400 · chip 12px w500 · badge 10px.
- letter-spacing `normal` en todo; sin uppercase.

### Layout
- Fondo `#F5F5F5` global; sidebar sin fondo propio (misma superficie) con items x=20, ancho 230px; contenido arranca en x=294.
- `main`: padding `30px 24px 0`.
- Header: botones icono 40×40, padding 8, `border-radius:9999px`, avatar 24×24 redondo; botones a y=15 (barra ≈ 70px).
- Grilla: `grid grid-cols-12 gap-6` (gap **24px**).
- Fila 1: hero 740×208 (8 col) + card 358×206 (4 col). Fila 2: 740×421 + 358×422. Fila 3: 3 KPI de 358×162 con 24px de gap (x=294, 676, 1058). Fila 4: card 358×404 + tabla.

### Componentes
- **Card**: `mat-card`, radio **16px**, sin borde, padding interno **24px**, sombra `rgba(145,158,171,.3) 0 0 2px 0, rgba(145,158,171,.12) 0 12px 24px -4px`. Variante hero: fondo `#165a50`, **sin sombra**, radio 16, padding 24.
- **Item de menú**: alto 48px, padding `11px 14px`, radio **10px**, margin-bottom 2px, gap 10px, 16px/500. Activo: fondo `#165a50` + texto `#fff`. Inactivo: transparente + `#030E09`.
- **Chip/badge**: `px-2 py-1` (8/4), pill, 12px/500. Variantes: outline `1px solid #165a50` + texto primary; relleno `#165a50` + blanco; contador error `#EF4444` 16×16 10px.
- **Botón**: radio 12px, padding horizontal 16px; icon-button redondo 40px; FAB radio 30px.
- **Tabla**: fondo blanco, th `10px 12px`, 14px/500, borde inferior `1px #E5E6E6`; filas 61px de alto, sin borde de fila.
- **Form field**: alto 40px, radio 12px. **Menu/popup**: radio 16px. **Dialog**: radio 12px, título 18/600, padding `20px 24px`.
- **Delta**: `+2.7%` verde / `-1.5%` rojo sobre pastilla tint 15%.

### Efectos
- Radios: 10 (menú) · 12 (botón/inputs/dialog) · 16 (card/menu) · 9999 (pill/icon-btn/avatar).
- Sombra única de elevación (arriba). Sin sombras en hero ni en menú.
- Transiciones: `transform .4s cubic-bezier(.25,.8,.25,1)`, `box-shadow .28s cubic-bezier(.4,0,.2,1)`.

### Espaciado (frecuencia medida)
10px (74) · 8px (67) · 11px (62) · 14px (55) · 4px · 12px · 16px · 24px (25) · 20px. Ritmo base 8/12/24.

## Taste DNA

**1. Un solo verde manda.**
Trigger: hay que marcar "estás aquí" y "acción".
Decision: `#165a50` es el único color de marca; el estado activo del menú y la card hero lo usan como relleno pleno con texto blanco; todo lo demás es blanco sobre `#F5F5F5`.
Reason: un acento saturado sobre superficie neutra guía el ojo sin necesitar bordes ni iconos.
Evidence: nav activo `rgb(22,90,80)` 230×48; hero `rgb(22,90,80)` 740×208; blanco = 59.3% del área.

**2. Elevación solo donde hay contenido.**
Trigger: cards sobre fondo gris.
Decision: sombra difusa de dos capas (2px halo + 24px offset-12) en cards blancas; la card hero y el menú no llevan sombra.
Reason: el blanco sobre `#F5F5F5` ya separa; la sombra solo se paga en superficies de datos, la hero se separa por color.
Evidence: `shadow-none!` en hero; `cardWithShadow` en el resto.

**3. Radio escalonado por jerarquía.**
Trigger: elementos anidados.
Decision: contenedor 16 → control 12 → ítem de lista 10 → indicador 9999.
Reason: lo que está dentro nunca es más redondo que su contenedor, salvo pills de estado.
Evidence: radios medidos 16/12/10/9999.

**4. Restraint: una familia, tres pesos, sin mayúsculas.**
Trigger: tablas y KPIs densos.
Decision: Onest 400/500/600, tamaños 12–24, sin uppercase ni tracking; la jerarquía sale de peso y color (`#030E09` vs `#686E6B`).
Reason: evita cabeceras gritonas; el dato (24px/600) pesa más que su etiqueta.
Evidence: weights 400×139, 500×24, 600×26; `textTransform: none`; letterSpacing `normal`.
