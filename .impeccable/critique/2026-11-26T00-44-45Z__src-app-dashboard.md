---
target: panel admin (dashboard)
total_score: 27
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:/Users/tomi/Desktop/GitHub/agencia-web-ai/src/app/(dashboard)"
timestamp: 2026-11-26T00-44-45Z
slug: src-app-dashboard
---
# Crítica del panel — src/app/(dashboard)

Method: dual-agent (A: d5b96842-8873-40b7-82e5-23559c011fc2 · B: 53b3aba1-bea4-4dc8-8e09-665f458710b7)

## Puntaje: 27/40 (Aceptable, borde alto)
| # | Heurística | Puntaje | Problema principal |
|---|---|---|---|
| 1 | Visibilidad del estado | 3 | Falta techo diario "1 de 60"; "Resuelto hoy" enterrado |
| 2 | Lenguaje del usuario | 3 | "Sin revisar" con tres significados; "Demo de plantilla" contra posicionamiento |
| 3 | Control y libertad | 2 | No se puede marcar contestada una respuesta dada por fuera |
| 4 | Consistencia | 2 | 7 botones amarillos en Hoy; "Listo para mandar" mezcla Publicar/Mandar; copy contradictorio Hoy vs Conversaciones |
| 5 | Prevención de errores | 3 | Mandar deshabilitado con motivo; "Firmar" falsos en la cola |
| 6 | Reconocer antes que recordar | 3 | Contestar exige recorrido de 4 pantallas; stepper móvil |
| 7 | Flexibilidad y eficiencia | 2 | Sin atajos; 36 Tab; scroll anidado Leads/Demos |
| 8 | Estética y minimalismo | 3 | Placeholders grises repetidos; pipeline ilegible en Hoy |
| 9 | Recuperación de errores | 3 | Alertas con qué hacer |
| 10 | Ayuda | 3 | Instrucciones cortas por pestaña |

## Especificidad
Parcial: marco propio (toldo, Archivo condensada, vidriera con vinilo, violeta = firma, atril). Falla en contenido diario: 26 placeholders "Sin vista previa" 11px en Hoy (demoThumb solo custom_page); Leads/Demos/Proyectos/Ajustes genéricos; falta techo diario; vinilo-sweep en cada montaje (vidriera.tsx:79).
Detector CLI: [] (también --no-config) sobre 56 .tsx. Overlay en 5 páginas: mayoría falsos positivos (demo dentro de vidriera, truncados intencionales, nested-cards = placeholders). Real: axe landmark-unique /leads 1440 (topbar.tsx:30, leads/page.tsx:166 sin aria-label); "Elegir todas" 48x43. Dudoso: leading 1.25 en name-display 17px.

## Prioridades
1. [P1] Botones "Firmar" falsos en la cola de Hoy (_hoy/queue.tsx:80-86): neutralizar, amarillo solo en atril, aria-label "Ver la decisión", foco a #atril. quieter + clarify.
2. [P1] Ciclo de respuesta roto: Hoy "Para contestar" → /leads/id (atril.tsx:433); copy contradictorio atril.tsx:430 vs conversaciones/page.tsx:239; Conversaciones sin "Redactar respuesta". clarify + harden.
3. [P1] Vidriera como placeholder (vidriera.tsx:53-60): estado propio por caso o sacar miniatura; sweep solo al publicar. distill + animate.
4. [P2] Techo diario ausente (page.tsx:199): "1 de 60" + medidor, repetir en Aprobaciones›Mandar. clarify + colorize.
5. [P2] Eficiencia: 36 Tab, sin j/k, scroll anidado, botón del atril en el pliegue, avanzar a la siguiente fila. optimize + layout.

## Personas
- Alex: sin atajos, buscador solo prospectos, orden recarga, 10 chips, elegir siguiente a mano.
- Sam: "Firmar: X" no firma; foco queda en la lista; skip link oculto bajo xl; tab activa fuera de pantalla en móvil.
- Tomi: 14 decisiones y 7 amarillos; ciclo Mandar con miedo a perder link; pausa poco visible en cola; contador de contestar inflado.

## Menores
Embudo que crece (133%); "Listo para mandar" mezcla; "Sin revisar" triple; pipeline Hoy ilegible; Ajustes muestra app_settings.monthly_ai_budget_usd; "Demo de plantilla"; stepper móvil; "Resuelto hoy" al fondo; Mandar marca enviado antes de salir (fuera de alcance); landmark-unique, Elegir todas 43px, leading 1.25.

## Preguntas
- ¿Vidriera solo en el atril y vinilo de texto en filas?
- ¿Respuestas calientes primero en Hoy?
- ¿Hoy necesita pipeline y "Nuevos sin revisar"?
