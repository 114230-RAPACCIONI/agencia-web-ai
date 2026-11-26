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
- Demos: a medida, una página de código por negocio (`src/components/demo/custom/<clave>/`, ver `docs/DEMO_A_MEDIDA.md`). Las plantillas por rubro y el motor generativo quedan como ejemplos internos y para demos viejas.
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
- Link público `/d/[token]`: token aleatorio de 32 bytes, en la base solo su hash. Lo lee `get_published_demo` (SECURITY DEFINER, `anon`): solo demos publicadas y vigentes (14 días). `noindex`, sin sesión, sin acceso a otras tablas. El link se muestra una sola vez; se puede regenerar o revocar. Hoy solo queda para links viejos: los nuevos van al sitio estático.
- Sitio estático de las demos (`sitio-demos/`, Cloudflare Pages): link fijo `<DEMOS_SITE_URL>/<public_slug>/` (16 bytes al azar). `npm run demos:subir` exporta las demos publicadas y vigentes con `output: "export"` (importa `DemoRenderer` de `src/`), las sube y escribe `live_slug`; el panel compara `live_slug` con `public_slug` para saber si el link anda (`src/lib/demos/site.ts`). Solo `service_role` escribe `live_slug` (trigger). Visitas: `record_demo_view_slug` (`anon`) desde el navegador. Detalle en `DEPLOYMENT.md`.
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

## Implementado (captación, fase 1: 2026-11-25)
- Búsqueda OSM (`src/lib/leads/osm.ts`): 21 rubros con varios filtros Overpass por rubro (`filters[]`, se unen en una sola consulta). Incluye restaurante, heladería, panadería, estética, odontología, veterinaria y óptica. Peluquería excluye barberías. Provincia opcional (`PROVINCES`, ISO 3166-2) para evitar ciudades homónimas; también es fuente de `region` si el lugar no trae `addr:province`. `contact:whatsapp` cuenta como teléfono.
- Campañas: columna `province_code` y unicidad por (país, rubro, ciudad, provincia) en `20261125100000_campaign_province.sql`.
- Piloto automático (`prepare.ts`): reemplazado en la Etapa A (ver abajo).
- Link público `/d/[token]`: `generateMetadata` con el nombre del negocio (título, descripción, `og:*`, `noindex`) y `opengraph-image.tsx` (1200x630, paleta del spec o neutra). Lectura compartida y cacheada por pedido en `src/lib/demos/public.ts`. `metadataBase` sale de `NEXT_PUBLIC_APP_URL` y está en el layout raíz: la imagen por convención de archivo se resuelve contra esa base.
- Primer mensaje: `angleFor` (`src/lib/outreach/angle.ts`) suma una línea si el último `lead_research` tiene una señal verificada; `draftMessage` audita qué ángulo usó.
- Límite conocido: Overpass público responde 502/504 seguido y OSM trae pocos teléfonos en localidades chicas.

## Implementado (captación, Etapa B: Overture + web vieja, 2026-11-26)
- Migración `20261126100000_overture_places.sql`: `leads.overture_id` (único por `country_code`), `lat`/`lon` (van juntos), `source_record` (jsonb, máx. 8 KB, solo la fuente y su licencia), `campaigns.daily_site_audits` (0 a 50, 0 = apagado), `automation_runs.audited` y las señales `old_site_score` / `old_site_signal` en `signal_codes`.
- Importador `scripts/import-overture.mjs` (`npm run import:overture`): lee Overture Maps Places directo del bucket público de S3 con DuckDB (`@duckdb/node-api`, solo devDependency; la app no lo importa). La localidad sale del polígono de `divisions/division_area` (región ISO, p. ej. `AR-X`); con `--bbox` se usa ese recuadro. Rubros mapeados a `taxonomy.primary` en `src/lib/leads/overture.ts`. Descarta `confidence` menor a 0,5 y los cerrados; `operating_status` viene vacío en casi todo AR y se toma como abierto. Solo escribe en Supabase local salvo `--remote`. `scripts/ts-hooks.mjs` deja que el script use los módulos TS de `src/lib`.
- Dedupe (`src/lib/leads/dedupe.ts`): `overture_id` > dominio > teléfono (últimos 10 dígitos) > nombre normalizado a menos de 250 m o en la misma ciudad. Correr el importador dos veces no duplica.
- Clasificación de web (`src/lib/leads/website.ts`): redes, link-in-bio, WhatsApp, portales (Booking, TripAdvisor, PedidosYa...), acortadores y sitios `gob.ar`/`gov.ar` no cuentan como web propia. Un lead con solo redes guarda el link en `website_url` con `has_website = false` y `domain = null`, y suma como "No tiene web". Los subdominios de constructores gratis (wixsite.com, blogspot, jimdo...) sí cuentan como web propia; la revisión los marca.
- Detector de web vieja (`src/lib/leads/site-audit.ts`): un GET a la portada (2 MB, 8 s, 3 redirecciones, protección SSRF de `profile.ts`). Señales con puntos: sitio caído 80, dominio estacionado 80, HTTPS roto 25, sin HTTPS 20, sin viewport 25, © de hace 3+ años 20, tecnología vieja (jQuery 1.x, Flash, frames) 20, constructor gratis 15, sin título 10, página pesada 10; tope 100. Se guarda como observaciones `verified` con la URL de evidencia.
- Score: con revisión ≥ 50 la web propia suma un bonus, pero el total del bloque web queda por debajo de "No tiene web" (40 contra 45).
- Panel: filtro "Sin página" / "Con web propia" en `/leads` (`?web=sin|propia`), columna Web (Sí / Solo redes / No), sección "¿Web vieja?" con botón "Revisar web" en la ficha, y la atribución de Overture con la licencia de la fuente.
- Piloto automático: paso de revisión entre descubrir y preparar, acotado por `campaigns.daily_site_audits` (apagado por defecto).
- Licencias: Overture Places es CDLA Permissive 2.0, con registros de Foursquare (Apache 2.0) y AllThePlaces (CC0 1.0). La ficha muestra fuente y licencia por lead.
- Límites conocidos: el dominio estacionado solo se detecta por textos típicos (una redirección a una página de "suspendido" del hosting no siempre se reconoce); algunos dominios de Overture apuntan a sitios ajenos; las búsquedas OSM todavía no guardan `lat`/`lon` en la inserción.
## Implementado (demos a medida, Etapa A: 2026-11-25)
- Migración `20261125110000_demo_custom_page.sql`: `demos.custom_page` (clave `nombre-vN`, formato validado, índice único: una página es de una sola demo). `request_demo_approval` acepta una demo con página; el hash de la aprobación suma `page:<clave>` (las aprobaciones viejas siguen valiendo). `demos_publish_guard` usa el mismo hash y no deja cambiar la página de una demo publicada. `get_published_demo` devuelve la clave.
- Registro: `src/components/demo/custom/metas.ts` (firmas) y `registry.tsx` (componentes). `DemoRenderer` la muestra primero; clave desconocida, aviso en vez de otra página. La imagen `og` usa la paleta de la firma.
- Firmas y parecido: `src/lib/demos/signature.ts` (tipografías, paleta con distancia CIE76, portada, motivo, orden de secciones). Umbral 3, y 2 contra una página vendida. `pageFitsLead` limita qué páginas se pueden asignar a cada demo (el panel y la acción del servidor).
- Congelado: `scripts/lock-page.mjs` guarda en `locks.json` el hash del código y las imágenes de una página; el test falla si cambia.
- Panel: demo «pendiente de diseño» con el resumen del lead (`src/lib/demos/brief.ts`, solo datos cargados y señales `verified`) y la elección de página. Se sacaron «Generar diseño» y la elección de plantilla.
- Piloto automático (`prepare.ts`): sin IA; abre la demo a medida pendiente de diseño para los mejores leads nuevos. Score sin «rubro con plantilla».
- Estilos por página en CSS plano con clases prefijadas (los CSS Modules no funcionan con la regla Turbopack).
- Pilotos: `bruma-cafe-v2` y `lumbre-cafe-v2` (cafeterías ficticias) se borraron el 2026-11-26 al cambiar el proceso de diseño; hay copia fuera del repo (`~/Desktop/trm-pilotos-2026-11-26.tar.gz`). Las v1 se habían borrado antes. No queda ninguna página registrada.

- Observado sin tocar: con token inválido, `/d/[token]` muestra la página 404 pero responde HTTP 200 (el `notFound()` ocurre dentro de `<Suspense>`). En `next start`, las rutas del panel registran avisos de `Date.now()` durante el prerender.
