# Despliegue

Entornos: local, pruebas, producción, cada uno con sus propias variables y proyecto Supabase.

- Vercel: conectar el repo de GitHub; variables por entorno. Verificar términos: el plan Hobby no permite uso comercial.
- Supabase: migraciones con la CLI; plan gratuito para desarrollo.
- Costos: activar servicios pagos solo cuando la etapa lo requiera (Claude API desde Etapa 5, dominio al publicar demos).
- Antes de producción: RLS probada, backups verificados, límites de gasto activos, prueba con la computadora apagada.

## Piloto automático (cron)
- Ruta: `GET /api/cron/automation`, protegida con `Authorization: Bearer $CRON_SECRET` (mínimo 16 caracteres). Sin secreto configurado responde 401.
- `vercel.json` la dispara de lunes a viernes a las 12:00 UTC; ajustá el horario a tu plan de Vercel.
- Arranca pausado: `app_settings.automation_paused` es `true` por defecto. Mientras esté así, la tanda no hace nada.
- Aplicar antes las migraciones, incluida `20261028120000_ai_usage_service_role.sql` `20261125100000_campaign_province.sql` (provincia en campañas), `20261125110000_demo_custom_page.sql` (página a medida) `20261127100000_message_handled_confirmed.sql` (respuestas contestadas por fuera y "¿Salió?"; sin ella, Conversaciones, Aprobaciones y el toldo fallan al leer `handled_at` y `confirmed_at`) y `20261128100000_demo_public_slug.sql` (link fijo de las demos; ver abajo). El piloto automático lee `campaigns.province_code` y la página pública lee `custom_page`: sin estas migraciones fallan.
- Las páginas a medida son código: se diseñan en local, se congelan (`node scripts/lock-page.mjs <clave>`) y se despliegan antes de asignarlas en el panel de producción.
- `NEXT_PUBLIC_APP_URL` debe ser la URL pública: arma la imagen de vista previa (`og:image`) de los links viejos `/d/[token]`.
- Prueba manual (local, con base de desarrollo): `curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/automation`. Con el interruptor activo devuelve `{"status":"paused"}`.

## Sitio de las demos (Cloudflare Pages)
Las demos publicadas no se sirven desde el panel: se arman como sitio estático (`sitio-demos/`) y se suben a Cloudflare Pages (plan gratis). Cada demo tiene un link fijo, `<DEMOS_SITE_URL>/<slug>/`, que existe recién cuando se sube.

- Migración: `20261128100000_demo_public_slug.sql` (`public_slug`, `live_slug`, `record_demo_view_slug`). Va antes de desplegar el panel. Las demos ya publicadas reciben su link al migrar, pero quedan en "Falta subir" hasta la primera subida.
- Flujo: publicar en el panel → `npm run demos:subir` → Mandar. El botón Mandar queda deshabilitado hasta que la demo esté en la web. Renovar el link cambia el slug y hay que volver a subir. Revocar, o que venza, la deja en "Falta bajar": el link sigue online hasta la próxima subida.
- Los links viejos `/d/[token]` siguen andando hasta que vencen. Los mensajes nuevos ya no los usan.

### Primera vez (una sola vez, con tu cuenta)
1. Crear una cuenta gratis en Cloudflare. El Account ID está en el panel de Cloudflare, en Workers & Pages (columna derecha).
2. Crear el token: My Profile → API Tokens → Create Token → Custom token, permiso **Account · Cloudflare Pages · Edit**, limitado a tu cuenta.
3. Crear el proyecto (el nombre arma la URL `https://<proyecto>.pages.dev`):
   `CLOUDFLARE_API_TOKEN=<token> CLOUDFLARE_ACCOUNT_ID=<id> npx wrangler pages project create <proyecto> --production-branch main`
   Si querés un dominio propio, se agrega en el proyecto → Custom domains, y ese pasa a ser `DEMOS_SITE_URL`.
4. Crear `.env.demos` en la raíz del repo (está fuera de Git por `.env*`):
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   SUPABASE_SECRET_KEY=sb_secret_...
   DEMOS_SITE_URL=https://<proyecto>.pages.dev
   CLOUDFLARE_API_TOKEN=...
   CLOUDFLARE_ACCOUNT_ID=...
   CF_PAGES_PROJECT=<proyecto>
   ```
5. En Vercel, agregar `DEMOS_SITE_URL` con el mismo valor (el panel arma el link con eso; sin la variable, en producción la demo se publica pero el panel no muestra el link ni deja mandar).
6. Probar sin subir: `npm run demos:subir -- --dry-run`. Después, `npm run demos:subir`.

### El comando
- `npm run demos:subir`: lee las demos publicadas y vigentes, arma `sitio-demos/out` con `next build` y lo sube con `wrangler pages deploy` (wrangler fijo en devDependencies). Si la subida sale bien, marca `live_slug` y registra `site.deployed` en la auditoría. Si falla, la base no se toca. Se puede correr las veces que haga falta.
- Flags: `--dry-run` arma sin subir ni escribir en la base; `--local` usa la base local (`.env.local`) y no toca Cloudflare; `--json` devuelve el resumen en JSON. En local, `npm run demos:ver` sirve lo armado en `http://localhost:8788`.
- Una demo que no se puede mostrar (página a medida que no está en el código) no se sube: el comando la lista y sale con código 1.
- Excepción a la regla de credenciales: este comando necesita la clave secreta de Supabase de producción en tu compu, solo en `.env.demos`. El armado del sitio no la recibe (solo la URL y la clave publicable, que van al navegador para contar visitas) y nunca se imprime.
- Lo que sube: la página de cada demo, su imagen de vista previa (`og:image`), un 404 neutral ("Esta propuesta ya no está disponible"), `robots.txt` que bloquea todo y `_headers` con `noindex`, `no-referrer` y cache de los assets. De `public/demo-assets` solo van las fotos de las plantillas y las de las páginas a medida que se suben.
- Las visitas se cuentan desde el navegador con `record_demo_view_slug` (sin IP ni datos del visitante). Las vistas previas de WhatsApp y el mail no ejecutan JS, así que no suman.
## Importar lugares de Overture (solo local)
- Migración: `20261126100000_overture_places.sql` (`npx supabase migration up` en local). Sin ella, el importador y la revisión de webs fallan.
- Comando (requiere Supabase local y `NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SECRET_KEY` en `.env.local`):
  `npm run import:overture -- --province AR-X --city "Villa General Belgrano" --rubros cafeteria,restaurante,alojamiento --dry-run`
  Sin `--dry-run` inserta. Otros flags: `--bbox oeste,sur,este,norte`, `--margin-km`, `--min-confidence` (0,5), `--limit` (300), `--release` (por defecto `OVERTURE_RELEASE` de `src/lib/leads/overture.ts`, hoy `2026-11-18.0`), `--json`.
- Rechaza URLs de Supabase que no sean locales; `--remote` existe pero no se usa sin aprobación.
- Tarda unos 25 a 30 s por localidad (lee el bucket público de Overture por HTTP; sin claves ni costo).
- La revisión automática de webs se activa por campaña con `daily_site_audits` (0 = apagada, máximo 50).
