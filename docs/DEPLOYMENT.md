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
- Aplicar antes las migraciones, incluida `20261028120000_ai_usage_service_role.sql`.
- Prueba manual (local, con base de desarrollo): `curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/automation`. Con el interruptor activo devuelve `{"status":"paused"}`.
