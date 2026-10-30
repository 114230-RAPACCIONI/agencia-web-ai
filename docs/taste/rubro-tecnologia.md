# Rubro: tecnología (servicio técnico, soporte informático, redes)

Estado: **PROPUESTA, pendiente de aprobación del admin.** Todavía no hay plantilla ni fila en `DEMO_REGISTRY.md`. Plantilla prevista: `tecnologia` (`src/components/demo/tecnologia-template.tsx`).
Caso que la origina: demo de «landing prueba» (lead de prueba, rubro «tecnologia»). **Corrección:** los servicios que figuraban acá (soporte técnico, reparación, redes, etc.) NO los cargó el admin: los inventó la IA a partir del rubro y se tomaron por reales. Los servicios del rubro «tecnología» no están definidos; los carga el admin por negocio.
Dirección repartida con `design-taste-frontend` (`draw.mjs --sector other --tone technical --direction dense-tiles`, seed 729462681). Candidatas descartadas: `type-only-statement` (necesita fotos grandes que no hay) y `one-motif` (el motivo sería un ícono genérico).

## Referencias
- Insumos leídos: `DEMO_REGISTRY.md`, `DEMO_ANTIPATRONES.md`, `DESIGN_REFERENCES.md`, `taste/research-landings.md`, `ui-prompts/PRESELECCION.md` y la skill `design-taste-frontend`.
- **Pendiente antes de construir (paso 2 del flujo):** correr `/taste <url>` sobre 2 o 3 sitios reales del rubro y guardar el resultado en `docs/taste/`. Candidatos a verificar, ninguno revisado todavía: guías de reparación y piezas ordenadas de iFixit; páginas de producto de hardware con tableros de piezas (Framework, Teenage Engineering); landings de servicio técnico local en `land-book.com` y `onepagelove.com`. Se analiza el patrón, no se copia texto ni marca.
- Competidor típico a evitar: servicio técnico con hero de foto de una persona sonriendo ante una notebook, tres tarjetas con ícono (soporte, reparación, redes) y banner violeta. Es el esqueleto que `DEMO_ANTIPATRONES.md` prohíbe.

## Decisiones
- **Idea:** en esta página, **la mesa de trabajo del técnico vista desde arriba** (bandejas con tornillos, cables, placas) se vuelve **un tablero de losetas pegadas**, una por servicio. Prueba contra el competidor: un servicio técnico cualquiera puede decir «reparamos», pero no tiene la orden de trabajo como pieza central; ese es el cierre.
- **Composición:** dirección «The well-kept board». Grilla de 12 columnas con 8 px de separación, losetas de cuatro tamaños, un solo radio, sin hero convencional: el nombre es la loseta más grande, una loseta de texto con la descripción, tres de imagen y una de acción en cobalto.
- **Tipografía:** Switzer (semibold titulares, regular cuerpo), única familia; no choca con ningún titular del registro. Requiere archivo local `src/app/fonts/Switzer-latin.woff2` (Fontshare, licencia gratuita para uso comercial, a confirmar al descargar) y `next/font/local` con `src` literal.
- **Paleta:** gris frío `#eef0f3`, superficie `#e2e5ea`, tinta `#0b0c0e`, un solo acento cobalto `#1f2de6`. Sin violeta, sin degradés, sin brillos. Distinta de las 13 paletas del registro.
- **Cosa viva (una sola):** «¿Qué le pasa a tu equipo?». El visitante elige un síntoma (no enciende, está lento, sin wifi, pantalla rota, instalar un programa) y la página resalta el servicio correspondiente del negocio y arma una **orden de trabajo** con su elección. El botón abre WhatsApp con ese texto armado. Con teclado, con el pulgar y con alternativa sin script (link a WhatsApp con el mensaje genérico). Usa solo los servicios que el negocio cargó.
- **Motion:** apertura de losetas tipo obturador al entrar cada sección (`transform`/`opacity`, menos de 300 ms, con `prefers-reduced-motion`), foco y presión en cada control.
- **Secciones, en orden:** tablero inicial (nombre, descripción, servicios, acción) → sobre el negocio con foto ancha y datos reales (dirección, horario) → servicios como losetas que se pliegan → orden de trabajo (la cosa viva) y contacto con barra de tres celdas.
- Datos de cada demo: nombre, rubro, servicios, horario, dirección, teléfono y WhatsApp del lead. Todo lo que falte queda sin mostrar, no se inventa.

## Imágenes
- Plan de 6 a 8 fotos de **ambiente del rubro**, de colecciones abiertas con `assets.mjs` (Wikimedia Commons / Openverse, solo licencias que permiten uso comercial): placa electrónica en detalle, conectores y cable de red, destornilladores y bandejas de piezas, mesa de trabajo. Se descargan con `--get`, se registran fuente y licencia, y el crédito va chico en el pie.
- Son **ambiente**, siempre rotuladas como referencia del rubro; nunca se presentan como el local, el equipo o el trabajo del negocio. Fotos propias solo si el negocio las manda.
- Un clip corto en bucle sin audio si aparece uno honesto con licencia libre; si no, no se pone.
- Sin fotos del negocio queda una loseta pensada como parte del tablero, no una caja gris.
- Tope de créditos de generación: no se usan imágenes generadas en esta plantilla.

## Límites
- Sin precios, plazos de reparación, garantías, marcas autorizadas, años de experiencia, cifras de clientes, reseñas ni testimonios. Los servicios y el horario salen del lead.
- La lista de síntomas de la cosa viva es genérica del rubro y se aclara en la página; el negocio la confirma antes de publicar.
- Fotos de ambiente y créditos: pendientes de descarga y revisión una por una.
- Falta verificar en Safari y Firefox; la verificación prevista es Chromium a 1200 y 390 px más `inspect.mjs` de la skill.
