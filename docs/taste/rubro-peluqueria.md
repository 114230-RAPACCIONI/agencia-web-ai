# Rubro: peluquería

## Analizado (capturas reales)
Serenity, Heleen Hulsmann, Il Colorista, Marco Ambrosi, Hof ten Damme, Suki.

## Patrones
- Máscaras de arco y círculo con bloques pastel.
- Serif liviana con una palabra en itálica de acento.
- WhatsApp como CTA principal de reserva (campo `whatsapp` en el contenido; si falta, cae a teléfono).
- Datos reales arriba (horario, dirección).

## Implementación (`peluqueria-template.tsx`)
- Instrument Serif + Onest; 4 paletas (`SALON_PALETTES`), elegida por negocio.
- Motivo propio: ondas de pelo en SVG (`HairStrands`), sello giratorio "Turnos", banda rotada con servicios, tarjetas en arco, bloque de contacto oscuro.
- Animaciones solo transform, con `prefers-reduced-motion`.

## Descartado
- Fotos de stock o inventadas: no tenemos fotos del cliente; el motivo gráfico las reemplaza.
- Testimonios y cifras: no se inventan.

## Pendiente
- Hueco para fotos reales del cliente.
- Opción WhatsApp en barbería.
