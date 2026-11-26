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
- Aplicar antes las migraciones, incluida `20261028120000_ai_usage_service_role.sql` `20261125100000_campaign_province.sql` (provincia en campañas), `20261125110000_demo_custom_page.sql` (página a medida) y `20261127100000_message_handled_confirmed.sql` (respuestas contestadas por fuera y "¿Salió?"; sin ella, Conversaciones, Aprobaciones y el toldo fallan al leer `handled_at` y `confirmed_at`). El piloto automático lee `campaigns.province_code` y la página pública lee `custom_page`: sin estas migraciones fallan.
- Las páginas a medida son código: se diseñan en local, se congelan (`node scripts/lock-page.mjs <clave>`) y se despliegan antes de asignarlas en el panel de producción.
- `NEXT_PUBLIC_APP_URL` debe ser la URL pública: arma la imagen de vista previa (`og:image`) del link `/d/[token]`.
- Prueba manual (local, con base de desarrollo): `curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/automation`. Con el interruptor activo devuelve `{"status":"paused"}`.

## Importar lugares de Overture (solo local)
- Migración: `20261126100000_overture_places.sql` (`npx supabase migration up` en local). Sin ella, el importador y la revisión de webs fallan.
- Comando (requiere Supabase local y `NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SECRET_KEY` en `.env.local`):
  `npm run import:overture -- --province AR-X --city "Villa General Belgrano" --rubros cafeteria,restaurante,alojamiento --dry-run`
  Sin `--dry-run` inserta. Otros flags: `--bbox oeste,sur,este,norte`, `--margin-km`, `--min-confidence` (0,5), `--limit` (300), `--release` (por defecto `OVERTURE_RELEASE` de `src/lib/leads/overture.ts`, hoy `2026-11-18.0`), `--json`.
- Rechaza URLs de Supabase que no sean locales; `--remote` existe pero no se usa sin aprobación.
- Tarda unos 25 a 30 s por localidad (lee el bucket público de Overture por HTTP; sin claves ni costo).
- La revisión automática de webs se activa por campaña con `daily_site_audits` (0 = apagada, máximo 50).
