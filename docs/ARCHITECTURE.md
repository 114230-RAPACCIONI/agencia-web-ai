# Arquitectura

```
Claude Code (local) -> GitHub -> Vercel (Next.js: dashboard + API)
                                   |-> Supabase (Postgres, Auth, Storage)
                                   |-> Claude API (solo servidor)
                                   '-> n8n Cloud (opcional, desde Etapa 5)
```

## Decisiones
- Un solo repo, una sola app Next.js (dashboard + backend).
- Mercado inicial: Argentina; el esquema es agnóstico (`country_code`) para vender afuera después. Las reglas por país viven en `docs/SALES_RULES.md`.
- MVP sin n8n: tareas programadas con Vercel Cron o `pg_cron`. n8n se suma solo si aporta (menos piezas, menos costo).
- Demos: dos carriles. (1) plantillas por rubro + contenido generado por IA para volumen; (2) diseño único hecho con Claude Code para leads calientes.
- Claude Code es herramienta de desarrollo, no corre en producción.
- Sin Redis, colas ni microservicios en v1.

## Esquema (Etapa 2) - requisitos
- Single-tenant: acceso por allowlist de admin (`profiles.is_admin`), RLS en todas las tablas + GRANTs verificados.
- `suppression_list` global (email/teléfono/dominio hasheados), independiente de `leads`: una baja sobrevive al borrado del lead.
- Unicidad: dominio/place_id en `leads`, `provider_message_id` en `messages`.
- `updated_at` por trigger, `audit_events`, `ai_usage` (costo por lead).
- Estado comercial del lead separado del estado de aprobación (`approvals`).

## Etapas
1. Fundaciones (hecha) 2. DB + seguridad 3. Dashboard + CRM 4. Demos 5. IA + automatizaciones 6. Conversaciones + deploy.
Criterio por etapa: lint, typecheck, tests y build en verde + verificación manual descrita en el PR.

## Esquema implementado (Etapa 2)
Migraciones en `supabase/migrations/`; tests de RLS y aprobaciones en `supabase/tests/database/` (`npm run db:test`). Tipos generados: `npm run db:types`.
- Acceso: `private.is_admin()` (lee `profiles.is_admin`). Registro público desactivado; todo usuario nuevo nace sin permisos y se promueve a mano con service_role/SQL.
- Privilegios: `anon` y `authenticated` no reciben nada por defecto; cada tabla hace sus GRANT mínimos y RLS filtra por admin.
- Aprobaciones en la base: un mensaje saliente solo pasa a `queued`/`sent`, y una demo a `published`, si existe una `approval` aprobada, vigente, sin consumir y con el hash exacto del contenido. Además `app_settings.outreach_paused` (true por defecto) bloquea todo envío.
- `suppression_list` y `audit_events`: sin UPDATE/DELETE desde el cliente; la auditoría es append-only también para roles privilegiados (trigger).
- `ai_usage`: solo lo escribe el servidor (service_role).
- Seed local (`supabase/seed.sql`): admin `admin@local.test` y 3 leads ficticios.

## Implementado (Etapa 3)
- Auth: `src/proxy.ts` refresca sesión y redirige a `/login`; `requireAdmin()` (`src/lib/auth.ts`) valida `profiles.is_admin` en cada página y server action. La RLS sigue siendo la barrera real.
- Clientes Supabase en `src/lib/supabase/` (solo clave publicable; sin service_role en la app aún).
- Rutas: `/login`, `/` (métricas reales), `/leads` (búsqueda + filtro por estado), `/leads/[id]` (detalle + cambio de estado), `/ajustes` (pausa de envíos). Cambios de estado y pausa quedan en `audit_events`.
- Tokens de NiceAdmin (marca `#165a50`, fondo `#f5f5f5`) en `globals.css`. Cacheo: `cacheComponents` activo, partes dinámicas dentro de `<Suspense>`.
- Requiere `.env.local` (ver `.env.example`); en local usar la clave publicable de `supabase status`.

## Implementado (Etapa 4)
- Plantilla `taller` (`src/components/demo/`), elegida por rubro en `src/lib/demos/templates.ts`. El contenido vive en `demos.content` y siempre pasa por `parseDemoContent` (texto plano, largos acotados). El contenido inicial sale solo de datos del lead; los servicios de ejemplo son genéricos del rubro y exigen marcar "revisado" antes de pedir aprobación.
- Flujo: `draft` → `request_demo_approval` → `pending_approval` → `decide_demo_approval` → `approved` → publicar (`published`). El hash aprobado se calcula en la base con la misma expresión que `demos_publish_guard`; si el contenido cambia, la aprobación no sirve.
- Link público `/d/[token]`: token aleatorio de 32 bytes, en la base solo su hash. Lo lee `get_published_demo` (SECURITY DEFINER, `anon`): solo demos publicadas y vigentes (14 días). `noindex`, sin sesión, sin acceso a otras tablas. El link se muestra una sola vez; se puede regenerar o revocar.
- Auditoría: `demo.created`, `content_saved`, `approval_requested`, `approved`, `approval_rejected`, `published`, `link_regenerated`, `revoked`.
- Nota técnica: la regla Turbopack `*.css` de `next.config.ts` rompe los CSS Modules (salen como CSS global); las plantillas usan Tailwind con variables locales.
- Pendiente: más plantillas, contenido generado por IA (Etapa 5), envío del link (Etapa 6), limitar intentos sobre `/d/[token]`.

## Implementado (Etapa 5, parte 1: texto con IA)
- Cliente de Claude propio con `fetch` (`src/lib/ai/claude.ts`): salida JSON por esquema (`output_config.format`), sin herramientas, timeout 90 s, reintentos acotados (`MAX_AI_RETRIES`, solo 429/5xx/red). Modelo por `ANTHROPIC_MODEL` (default `claude-opus-5-5`). Un `refusal` se trata como error.
- Sin `ANTHROPIC_API_KEY` corre en modo simulado: devuelve texto de prueba con la marca `[SIMULADO`, y `saveContent` no deja marcar "revisado" mientras esa marca esté en el contenido.
- Flujo "Generar con IA" (`generateContent`): redacción (datos del lead + servicios base del rubro) y segunda pasada de humanizer en español rioplatense (`humanizer-es.ts`). Deja la demo sin revisar; la aprobación sigue siendo obligatoria.
- Anti-invención (`grounding.ts`): se rechaza texto con cifras, contactos o frases de trayectoria/garantía que no estén en los datos; un reintento y después error.
- Gasto: `assertBudget` corta al llegar a `app_settings.monthly_ai_budget_usd`; cada llamada se registra en `ai_usage` vía `record_ai_usage` (security definer, solo admin). La app no usa `service_role`.
- Los datos del lead viajan dentro de `<datos>` y se declaran no confiables en el prompt.
- Fuentes de inspiración por rubro: `docs/DESIGN_REFERENCES.md`.
- Pendiente: investigación por rubro con `/taste` y más plantillas; fallback server-side de refusals.

### Etapa 5: texto con API y copy-paste (2026-10-27)
- Hay dos vías, ambas dejan la demo sin revisar y pasan por el control anti-invención:
  - **Generar con IA** (acción `generateContent` en `demos/[id]/actions.ts`): llama a `generateDemoCopy` con la API de Anthropic (`ANTHROPIC_API_KEY` en `.env.local`). Solo en demos en borrador; audita `demo.copy_generated`.
  - **Texto con Claude** (copy-paste, acción `importContent`): pedido para pegar en la suscripción de Claude y JSON de vuelta, sin costo de API.
- Verificado con key real: ~USD 0.012 por demo (2 llamadas, ~8 s con `claude-sonnet-5-5`); filas en `ai_usage` vía `record_ai_usage`.
- Antes de usar la API en volumen: fijar `monthly_ai_budget_usd` en `app_settings` y un límite de gasto en la consola de Anthropic (`docs/SECURITY.md`).
- Límite conocido: la generación es por demo, no en lote.
- Plantillas: `taller` (pendiente de rehacer con el nivel de la de barbería) y `barberia` (ver `docs/taste/rubro-barberia.md` y `docs/taste/research-landings.md`). Peluquería, gastronomía y panadería todavía no tienen plantilla.

## Implementado (Etapa 6, parte 1: envío asistido)
- Mapa del embudo y orden de trabajo: `docs/MAPA.md`.
- En la demo publicada (`/demos/[id]`): redactar mensaje por canal (WhatsApp/email) → editar → pedir aprobación → aprobar → "Preparar y marcar enviado". Acciones en `demos/[id]/outreach-actions.ts`, lógica pura en `src/lib/outreach/message.ts`.
- El cuerpo guarda `{{LINK}}`; al enviar se genera un link nuevo (el token no queda en la base) y se abre `wa.me` / `mailto:` con el texto final. `provider = 'manual'`: "enviado" significa abierto para mandar, no confirmado por un proveedor.
- La base exige aprobación vigente con el hash exacto y `outreach_paused = false` (trigger existente). La app además revisa `suppression_list` (hash con `SUPPRESSION_PEPPER`; sin pepper no se envía) y que el texto no tenga datos sin completar (`OUTREACH_SENDER`).
- Prospecto: botón "Dar de baja" (guarda teléfono/email hasheados y descarta el lead).
- Verificado: lint, typecheck, 37 tests, build, `db:test`, y un recorrido por la API local (RLS) con el admin del seed. No se probó la pantalla en un navegador.
- Pendiente: registrar visitas a la demo, respuestas entrantes manuales, alta de leads.
