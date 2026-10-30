# Plan de captación y conversión

Estado: borrador para aprobar (2026-10-27). Todo número de esta página es un **supuesto** hasta que lo reemplace un dato medido en el propio sistema.

## Meta y qué hace falta para llegar
Meta: 2 compradores por día. Contactos necesarios = 2 ÷ (compradores por contacto).

| Escenario (supuesto) | Compradores por contacto | Contactos nuevos por día | Por semana (5 días) |
|---|---|---|---|
| Conservador | 0,5 % | 400 | 2000 |
| Base | 1 % | 200 | 1000 |
| Optimista | 2 % | 100 | 500 |

- Los porcentajes no vienen de ninguna medición propia: son órdenes de magnitud de ventas en frío a negocios chicos. El piloto sirve para medirlos.
- Cada lead recibe como máximo 1 mensaje inicial y 2 seguimientos espaciados. Los seguimientos no suman leads nuevos.
- Leads contactables por día ≈ contactos nuevos por día. Un mes con 200 por día son unos 4400 negocios con teléfono o email, repartidos en muchas combinaciones de rubro y ciudad.

## Capacidad real de envío (el cuello de botella)
| Canal | Cómo funciona hoy | Techo razonable |
|---|---|---|
| WhatsApp | `wa.me` abierto a mano, un toque por mensaje | 60 a 100 por día por una persona. Mandar en frío en volumen desde un número común arriesga el baneo. |
| Email | No hay envío. Falta proveedor, dominio propio con SPF, DKIM y DMARC, y baja en un clic | Calentar el dominio: 20 a 50 por día al inicio, subir por semanas según rebotes y quejas. |

Conclusión: 2 compradores por día solo es alcanzable con email a volumen y conversión del escenario base o mejor. En las primeras semanas la meta realista es **medir**, no cumplir.

## Límites a respetar
- `docs/SALES_RULES.md`: primer contacto con aprobación humana; hoy dice «no inicia en frío a escala». Subir el volumen exige que el admin lo decida y que un asesor lo revise (Ley 25.326, Registro No Llame, normas por canal). No se cambia por iniciativa del código.
- Cada mensaje: quién escribe, motivo y baja. Las bajas van a `suppression_list` y se respetan al instante.
- Costo de IA: un texto de demo y un mensaje por lead. Se mide en `ai_usage`; el tope mensual actual (USD 20) se sube a propósito.
- Overpass/OSM: una consulta por campaña y corrida, con timeout.
- Vercel: una corrida no entra en una sola ejecución con cientos de leads; el pipeline trabaja en tandas.

## Fases
| Fase | Contenido | Estado |
|---|---|---|
| 1 | Base de datos: campañas, corridas, candado, `osm_id`, interruptor | Hecha |
| 2 | Pipeline en tandas: busca, deduplica, puntúa, prepara demo y mensaje de IA, deja todo en aprobación | Hecha: `discover`, `prepare` y orquestador `runBatch` (con tests) |
| 3 | Ruta de cron con secreto, `vercel.json` y corrida manual de prueba | Hecha: ruta `/api/cron/automation` y `vercel.json`. Falta la corrida real (requiere `CRON_SECRET` y la migración `20261028120000`) |
| 4 | Bandeja de Aprobaciones con aprobación en bloque y envío de un toque | Hecha: `/aprobaciones` (aprobar demos, publicar, aprobar mensajes en tandas de hasta 50; envío un toque por mensaje). Falta armar mensajes en bloque desde demos publicadas |
| 5 | Seguimientos programados (máx. 2) y registro de respuestas | Hecha: el cron (`scheduleFollowups`) deja el seguimiento 1 (a los 3 días) y el 2 (4 días después) como mensaje pendiente en `/aprobaciones`; se frena con respuesta, baja, tope de 2 o sin demo publicada. Respuestas: registro manual en `/leads/[id]`. Falta aplicar la migración `20261029100000` y definir `OUTREACH_SENDER` |
| 6 | Métricas del embudo por campaña, rubro, mensaje y plantilla | Hecha en parte: `/metricas` (vista `lead_funnel` y función `funnel_by`, migración `20261030100000`, por campaña, rubro y plantilla; ventana todo/30/7 días). «Versión de mensaje» (`messages.variant`: directo/pregunta/observación, reparto parejo) y «reunión» (`leads.meeting_at`, botón en la ficha del lead) hechas en la migración `20261101100000`. Falta aplicar las migraciones |
| 7 | Envío por email (proveedor, dominio, baja) | Pendiente, requiere tu decisión |
| D | Base de referencias de diseño, matriz por rubro y selector (ver abajo) | En paralelo a 2 a 4 |

## Métricas del embudo (se miden desde la fase 6)
Leads encontrados → contactables → mensajes aprobados → enviados → demo abierta → respuesta → reunión → venta. Se corta por campaña, rubro, plantilla y versión de mensaje. Decisión de mejora: la etapa con mayor caída sobre su base de comparación.
Piloto: 2 a 3 semanas con 50 contactos por día antes de escalar.

## Base de referencias de diseño (fase D)
Acceso a las 15 fuentes, verificado el 2026-10-27 con una consulta HTTP identificada y `robots.txt`:

| Fuente | Acceso | Nota |
|---|---|---|
| Curated Design | 200, sin bloqueo | Explorable |
| One Page Love | 200 | Explorable |
| Awwwards | 200 | Explorable, términos de uso por revisar |
| Navbar Gallery | 200 | Explorable |
| CTA Gallery | 200 | Explorable |
| Footer Design | 200 | Explorable |
| Component Gallery | 200 | Explorable, enlaza a sistemas de diseño públicos |
| Hugeicons | 200 | Revisar licencia por paquete antes de usar iconos |
| Mobbin | 200 | Gran parte del contenido exige cuenta |
| Rebrand Gallery | 200 | Explorable |
| Recent Design | 200 | Explorable |
| Refero | 200 (4 KB) | Aplicación que carga por script: probable cuenta |
| Landing Love | **403** | Bloquea el acceso automático |
| Land-book | **403** | Bloquea el acceso automático |
| SaaSpo | **403** | Bloquea el acceso automático |

Las tres con 403 no se evaden: se documenta la limitación y se usa el sitio original de cada ejemplo o una consulta manual del admin.

Estados: `sin investigar` → `parcial` → `documentada` → `integrada y probada`. Una fuente solo pasa a `documentada` si se examinaron ejemplos concretos y no solo la portada.

Diseño propuesto, sin tablas nuevas al principio:
- Archivos versionados en `docs/design-kb/` (un JSON por referencia, con esquema validado en tests). Campos: URL, fuente, rubro, tipo de página, estilo, colores y tipografías observadas, orden de secciones, hero, navegación, componentes y CTA, patrones de UX, licencia, fecha, estado, y **observado** separado de **inferido**.
- Sin métricas de conversión inventadas: el campo no existe hasta que haya evidencia.
- Selector en código: dado rubro y objetivo, devuelve de 2 a 4 referencias y una estructura de secciones; combina patrones de varias, no copia una página.
- Matriz por rubro en `docs/design-kb/rubros.md`: secciones imprescindibles, opcionales, funciones prioritarias y CTA. Rubros iniciales: los 14 de tu lista.
- Hoy hay 3 plantillas (peluquería, barbería, taller; taller pendiente de rehacer). No hay una base común que elija estructura: es la tarea de fondo de esta fase.

## Qué ya funciona (hoy)
Alta manual y CSV, búsqueda OSM, score, análisis de web, demo con texto de IA y reglas aprendidas, publicación con aprobación, envío asistido, aperturas, respuestas a mano, proyectos y aprendizaje. Detalle en `docs/MAPA.md`.
