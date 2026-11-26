# Agencia Web AI

Panel administrativo y backend de una agencia web automatizada. Ver `CLAUDE.md` y `docs/`.

## Local
```bash
npm install
cp .env.example .env.local   # completar cuando una etapa lo requiera
npm run dev                  # http://localhost:3000
```
Chequeos: `npm run lint && npm run typecheck && npm test && npm run build`

## Estado
Embudo completo en local: búsqueda de leads (OSM e importación de Overture Maps), score, análisis de web, demos a medida (una página por negocio), aprobación, envío asistido, aperturas, respuestas, proyectos, métricas y piloto automático. Estado por paso en `docs/MAPA.md`; despliegue en `docs/DEPLOYMENT.md`.
