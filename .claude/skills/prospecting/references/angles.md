# Ángulos de venta por señal

Combinaciones de señales verificadas → primera línea con motivo. Regla: **solo señales con
`verified` en la ficha del lead**; las `guess` pueden orientar una hipótesis pero no se
afirman como hecho. Nunca inventar precio, testimonio ni resultado. Nunca descalificar a la
agencia actual: su cliente ya valora tener web.

| Señal verificada | Ángulo (ejemplo de primera línea) | Cautela |
|---|---|---|
| Sin web (`has_website: false`, sin URL) | «Les armé una propuesta de sitio, sin compromiso:» (default actual) | No afirmar «vi que no tienen web»: el dato viene de OSM y puede estar desactualizado. La propuesta habla por sí sola. |
| Solo redes (`website_url` de Instagram/Facebook/WhatsApp, `has_website: false`) | Mismo default que sin web; se puede sumar «Vi que los encuentran por [red]; una página propia les deja mostrar todo en un lugar» | Nombrar solo la red que figura en la ficha. No decir que la red «no alcanza» ni criticar cómo la usan. |
| Web vieja (`old_site_score` ≥ 50, `verified`) | Usar el motivo puntual de `old_site_signal`: «Su web dice © [año] y no se adapta al celular; les armé una versión actualizada» | Nombrar solo señales verificadas, con el dato tal cual (el año del ©, la falta de HTTPS). Sitio caído o estacionado: puede ser algo pasajero o que ya cerraron; volver a revisar antes de escribir y decirlo con cuidado («no pude abrir su web»), nunca «su web no existe». Revisión de más de 30 días: repetirla. |
| Web sin HTTPS | «Vi que su sitio abre sin HTTPS; hoy los navegadores lo marcan como no confiable» | Verificado solo si `https: false` con confianza `verified`. |
| Web no adaptada a celular | «Su sitio no está adaptado al celular, y la mayoría de sus clientes entran por ahí» | Ídem. |
| Sitemap sin actualizar 3+ años | «Su última actualización registrada es de [año]; les dejé una versión actualizada» | Mostrar el año que declara el sitemap, no decir «desactualizada» sin más. |
| Sin schema SEO | «Su sitio no tiene datos estructurados: Google muestra menos de su negocio» | Ángulo tibio; sirve como segundo mensaje o dato de la demo, no como apertura fría fuerte. |
| Google Ads o Meta activos | «Veo que invierten en publicidad; una landing que convierta hace que ese gasto rinda más» | Señal de presupuesto, no de problema. Tono de oportunidad. |
| Agencia actual (`incumbent_agency`) | «Vi que su sitio lo hizo [agencia]. Les propongo una segunda opinión y una alternativa» | **Nunca** insultar ni descalificar a la agencia; si hay respuesta defensiva, escalar al admin. El nombre sale del footer, no se repite si la etiqueta de atribución es dudosa. |
| Email publicado en la web (`contact_email`) | Usar como canal cuando no hay teléfono, con saludo a «equipo» si es genérico (`info@`, `hola@`) | Si es `guess` (texto plano), preferir WhatsApp/teléfono. |
| Bloquea rastreadores de IA | Dato para demo/marketing: «su sitio no aparece en las búsquedas de IA» | Solo como argumento dentro de una conversación ya abierta, no como apertura. |
| Web rápida y moderna (sin problemas) | Bajar la prioridad del lead: no es el caso «rescatar». Mensaje opcional de rediseño/crecimiento | Si tiene todo bien y no hay ángulo, mejor no escribir: el volumen no es el objetivo, la respuesta sí. |

## Orden de combinaciones más fuertes

1. Sin web + teléfono → caso ideal (score alto + plantilla disponible).
2. Web sin HTTPS/no responsive o web vieja verificada (revisión ≥ 50) → problema concreto y verificable.
3. Web abandonada (3+ años) + agencia actual → «rediseño» con interlocutor que ya paga por esto.
4. Ads activos + cualquier problema de la web → presupuesto + dolor.

## Canal

- Teléfono → WhatsApp (`sendHref`), con horario razonable.
- Solo email → email con asunto corto; identificación, motivo, baja en el primer mensaje.
- Nunca los dos a la vez en el mismo día; un contacto inicial y máximo 2 seguimientos
  (regla de campaña vigente).
