---
version: 1
slug: "src-app-dashboard"
primary_target: "src/app/(dashboard)"
related_targets: ["src/app/(auth)/login"]
---

# Panel de TRM Estudio (dashboard y login)

Alcance: `src/app/(dashboard)` y `src/app/(auth)/login`. Modo: Operate. Un solo usuario (Tomi), una sesión larga por día en escritorio; celular secundario.

Tarea: decidir y destrabar el próximo paso de cada prospecto. Primera pantalla de Inicio = la cola de decisiones (lo que espera firma y lo listo para mandar), con la acción a un clic. Se sentiría mal si parece un kit genérico, si esconde información, si es lento de usar o si parece un juguete.

Restricciones: no se tocan las acciones de servidor, la base, la lógica de aprobaciones, `/d/[token]` ni `src/components/demo/**`. Sin dependencias nuevas; la fuente entra como archivo local.

Maquetas: el plan aprobado fija prototipos HTML (`.impeccable/panel/proto/`, capturas en `.impeccable/panel/shots/`) en lugar de imágenes generadas; esos prototipos cumplen el papel de la maqueta aprobada.

## Direction contract

THESIS: Cada prospecto es un negocio de barrio y su demo es su vidriera nueva; el panel muestra la vidriera real de cada uno junto a la decisión que falta. Rechaza el dashboard SaaS de tarjetas KPI, barra lateral oscura y gráficos de área.

OWN-WORLD: Toldo verde botella (#1d4634) como barra superior con la marca en letra de vinilo condensada; fondo claro verde grisáceo; superficies blancas planas con borde, sin sombras ni degradés. Amarillo vinilo (#f6c31c) solo en la próxima acción. Estados en tonos pálidos con texto oscuro del mismo tono. Archivo (Omnibus-Type): ancho normal para la interfaz, condensada para nombres y cifras grandes. La vidriera: miniatura real de la demo en marco de aluminio con marquesina; vacía si falta diseño; persiana baja si está cerrada.

STORY: Tomi entra, ve qué espera su firma y qué está listo para mandar, mira la vidriera, firma o manda en un clic y sigue con el próximo; nada sale sin su firma.

FIRST VIEWPORT: Barra toldo de 56 px con navegación y contadores. Título "Hoy" con el resumen del día y el techo de envíos a la derecha. Dos columnas: la cola agrupada (Esperando tu firma, Listo para mandar, Para diseñar, Resuelto hoy) con filas de 64 px y miniatura; a la derecha, fija, la vidriera grande del ítem elegido con el bloque de decisión y "Firmar y publicar" en amarillo.

FORM: Vidriera de barrio, candidato 7 de mi lista (ronda 2), seed 566b223c, re-roll 1. Raises: techo diario visible (casete), color fuerte solo en lo apretable (app cálida), lo resuelto queda atenuado (catálogo de convención), cada dato una vez por pantalla (Factory Records), cifras tabulares (Ikeda). Movimiento propio: al publicar, el vinilo de la marquesina cambia a "Publicada" con un barrido de 280 ms.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
