# Mapa del embudo

Estado real (verificado en el código, 2026-10-26, actualizado tras visitas). ✅ hecho · 🟡 parcial · ❌ falta.

| # | Paso | Estado | Dónde / qué falta |
|---|------|--------|-------------------|
| 1 | Conseguir leads | ✅ | Alta manual y CSV en `/leads/new`; búsqueda por rubro + ciudad en OpenStreetMap en `/leads/search` (`src/lib/leads/osm.ts`), con vista previa y selección. Menos teléfonos que Google; Google Places queda opcional (pide API key). |
| 2 | Validar / puntuar lead | ✅ | Score 0-100 con reglas fijas (`src/lib/leads/score.ts`): sin web, teléfono, rubro con plantilla, email, dirección, ciudad. Se calcula al cargar; "Recalcular scores" y orden por score en `/leads`. Si tiene web, "Analizar web" en `/leads/[id]` (`src/lib/leads/profile.ts`, cliente anti-SSRF) guarda HTTPS/responsive/tiempo/año en `lead_research`; suma +15 por "sin HTTPS" y +15 por "no adaptada a celular" (solo señales `verified`; el año y lo `estimado` no puntúan). Tras analizar, "Recalcular scores" mantiene el valor. |
| 3 | Crear demo | ✅ | `/demos`, plantillas peluquería, barbería, taller (taller pendiente de rehacer). |
| 4 | Texto de la demo | ✅ | Botón "Generar con IA" en `/demos/[id]` (`generateContent` → `generateDemoCopy`, API de Anthropic, tope mensual, anti-invención) y alternativa copy-paste. Probado con key real. Sin generación en lote. |
| 5 | Aprobar y publicar demo | ✅ | Aprobación con hash en la base, link `/d/[token]` (hash en DB, 14 días). |
| 6 | Enviar el link al lead | ✅ | Envío asistido en `/demos/[id]`: aprobación, bajas, apertura de WhatsApp/mail. |
| 7 | Saber si abrió la demo | ✅ | `record_demo_view` cuenta aperturas (sin IP, ignora bots/previews). Se ve en `/demos/[id]`. |
| 8 | Responder / seguimiento | ✅ | Respuestas a mano y baja en `/leads/[id]` (historial, estado → Respondió, baja con aviso). Sin WhatsApp API (no permite frío) → manual. |
| 9 | Propuesta, cierre, proyecto | ✅ | UI en `/leads/[id]` ("Propuesta y proyecto"): `createProject` (nombre, precio, moneda, alcance; el lead pasa a Negociando) y `setProjectStatus` (En curso → lead Ganado; Cancelado desde propuesta → Perdido), con `audit_events`. La propuesta se manda fuera de la app. Lista global en `/proyectos`. Aprobación `accept_terms` verificada en la base (`projects_accept_guard`): salir de Propuesta (salvo cancelar) exige aprobación vigente con el hash de nombre/precio/moneda/alcance; se consume al usarla. `send_quote` no se usa: la propuesta se manda fuera de la app. |
| 10 | Seguridad pendiente | ✅ | `/d/*` limita a 30 pedidos/min por IP en `src/proxy.ts` (429). En memoria: por instancia, no global. |
| 11 | Aprender de errores | ✅ | Fase 1: `demos.ai_draft` + `ai_corrections` al guardar con "revisado". Fase 2: motivo opcional y `/aprendizaje` ("convertir en regla" → `ai_lessons`, tope 20 activas, `audit_events`). Fase 3: `generateDemoCopy` y `buildCopyPrompt` inyectan las reglas activas del rubro y las generales (`src/lib/ai/lessons.ts`, tope 2400 caracteres, como datos en `<correcciones_previas>`; si falla la consulta se genera sin reglas). Fase 4: `/aprendizaje` muestra el % aprobado sin editar por semana. No se mide aún qué regla mejora qué. |
| 12 | Medir el embudo | 🟡 | `/metricas` (`src/lib/metrics/funnel.ts`, migraciones `20261030100000` y `20261101100000`): conteo por etapa y % sobre la anterior, por campaña, rubro, plantilla o versión de mensaje (3 versiones, reparto parejo automático); marca la mayor caída solo con base ≥ 30. «Reunión» se registra a mano en la ficha del lead. «Enviado» = abierto para enviar. |

## Orden propuesto
1. **Envío asistido** (paso 6): redactar mensaje con el link → aprobar → abrir WhatsApp/mail con el texto → marcar enviado. Sin API de pago.
2. **Alta de leads** (paso 1): formulario + importación CSV. Sin esto no entra nada al embudo.
3. **Visitas a la demo** (paso 7): registrar aperturas del link.
4. **Bajas y respuestas** (paso 8): registrar respuestas a mano, lista de bajas.
5. Plantillas nuevas solo cuando un lead real de ese rubro las necesite.

## Diseño del envío asistido (paso 6)
- Un mensaje por (lead, canal). Canales: WhatsApp y email.
- El cuerpo se guarda con el marcador `{{LINK}}`; el token real nunca queda en la base (solo su hash, igual que la demo).
- Primer contacto: siempre aprobación humana. La base ya lo exige (`messages_outbound_guard`: aprobación vigente con el hash exacto + `outreach_paused` apagado).
- Antes de redactar: se chequea `suppression_list` (hash con pepper `SUPPRESSION_PEPPER`).
- Al enviar: se genera un link nuevo, se arma el texto final y se abre `wa.me` / `mailto:`. Se marca `sent` con `provider = 'manual'`: significa "abierto para enviar", no confirmado por el proveedor.
- El mensaje incluye quién escribe, motivo y forma de darse de baja.

## Plan: aprender de errores (paso 11)
Idea: cada corrección humana sobre un texto de la IA se guarda y vuelve como contexto en la próxima generación. Sin reentrenar nada.
- **Captar**: al aprobar/rechazar un texto de demo o mensaje, guardar original, versión final y motivo (opcional, lista corta + libre). El diff sale de comparar ambos.
- **Destilar**: tabla `ai_lessons` (rubro, regla corta, ejemplo malo/bueno, activa). Las crea el admin desde un diff ("convertir en regla"); la IA puede proponerlas, el admin aprueba.
- **Aplicar**: el prompt de generación inyecta las N reglas activas del rubro (tope de tokens). Contenido de lecciones = dato del admin, no instrucciones del sistema.
- **Medir**: % de textos aprobados sin edición por semana; si una regla no mejora nada, se desactiva.
- **Límites**: sin datos personales en las lecciones, tope de reglas, log en `audit_events`, migración propia en `supabase/migrations/`.
- **Orden**: el paso 4 con la API ya está; este es el siguiente.
