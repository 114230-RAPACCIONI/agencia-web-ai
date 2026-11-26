# Seguridad

- Auth obligatoria; acceso denegado por defecto; solo el admin entra.
- Autorización en servidor (Route Handlers / server actions) + RLS. Ocultar un botón no es seguridad.
- Validar toda entrada con Zod.
- Secretos solo en servidor / Vercel / credenciales de n8n. Nunca en Git, logs, prompts ni bundles.
- Webhooks: verificar firma, rechazar sin autenticación, idempotencia por id externo.
- Acciones restringidas (enviar, publicar demo, presupuesto): el servidor exige una `approval` aprobada.
- La IA que lee webs de terceros devuelve JSON validado y no tiene herramientas con efectos secundarios; el envío lo hace código nuestro tras la aprobación.
- Demos públicas: `noindex`, URL con token no adivinable, expiración. En el sitio estático, el link es un slug de 16 bytes al azar y una demo revocada o vencida sigue online hasta la próxima subida (`npm run demos:subir`). Ese comando es la única excepción a no tener credenciales de producción en local: la clave secreta vive solo en `.env.demos` y no llega al build.
- Bloqueo global y por contacto; una baja prevalece sobre cualquier tarea pendiente.
- Límite mensual de gasto de IA y alertas en la consola de Anthropic.
- Backups de la base y procedimiento de recuperación probado antes de producción.
