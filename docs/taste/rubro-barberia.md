# Rubro: barbería

Plantilla `barberia` (`src/components/demo/barberia-template.tsx`), construida sobre el kit `src/components/demo/kit/`.

## Base de investigación
Ver `research-landings.md`. Referencias directas: Crisp, Porem y Balls (barberías), Délice y Bernice (sello y color plano), Pinchman's (franja con datos), Apocalypse (botón sticker, voz de marca), Impasto (tipografía como imagen), footer.design (footer tipográfico).

## Decisiones (propias, no copiadas)
- Titular gigante en Anton, nombre partido en 1-3 líneas equilibradas y escalado para ocupar el ancho (`splitLines` + `fitVw`).
- Una bajada en Instrument Serif cursiva en el color de acento.
- Franja superior con dirección, teléfono y horario reales; cinta con los servicios en trazo; banda diagonal de poste de barbería como motivo del rubro (CSS, sin imágenes).
- Sello giratorio con la acción principal; botones sticker con sombra desplazada.
- "La casa": texto serif mediano a la izquierda y motivo SVG propio (poste, navaja, tijera) a la derecha, sobre papel. Servicios y teléfono en Instrument Serif; Anton solo en titular, botones y cinta. Bloque de contacto en campo de color plano; footer con wordmark que sangra.
- Acento distinto por negocio (5 colores curados, elegido por hash del nombre) con tinta de contraste.
- Barra de acciones pegada abajo en celular (Llamar / Cómo llegar).
- Movimiento solo con transform; se apaga con `prefers-reduced-motion`.

## Límites
- Sin fotos, testimonios, precios ni reseñas: no hay datos reales de los que sacarlos. Falta un hueco opcional de fotos para que el cliente las sume.
- Verificada con capturas en Chromium 1440 y 390 px sobre datos ficticios locales. No se probó en Safari ni Firefox.
