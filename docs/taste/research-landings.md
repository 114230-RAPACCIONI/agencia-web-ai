# Investigación de landings (2026-10-26)

Método: se listaron sitios reales desde Awwwards (categorías food-drink, barbershop, bakery, coffee, automotive) y se capturaron en Chromium headless (4 capturas por sitio + estilos). También se abrieron navbar.gallery, cta.gallery, footer.design, recent.design, curated.design y landing.love como catálogos de componentes. No se copia texto, imágenes ni marca: se extraen patrones.

Sitios analizados: Crisp, Porem, Balls (barberías); Impasto Forno Antico, Délice, Bernice, Pinchman's, Nine Times (gastronomía/panadería); Apocalypse Coffee (café); HB Body, Voss, Forge (automotriz, poco útil: industrial o de lujo). Freshcut devolvió 503.

## Lo que hace distintos a los buenos
1. **Tipografía como imagen.** Titular gigante que ocupa el hero: Impasto apila palabras en mayúsculas finas de ~150 px; Bernice usa un grotesk pesado a pantalla completa; Délice mezcla serif display en pesos y cursivas. Nunca un H1 "normal" de 40 px.
2. **Un campo de color plano y saturado** (rojo de Délice, naranja de Apocalypse) en lugar de gradientes o fondo blanco con tarjetas.
3. **Voz de marca en el copy.** "It's the end... of bad coffee", "Handmade, with an extra pinch of love". El titular tiene personalidad y cabe en una línea de pared.
4. **Datos útiles arriba, no escondidos.** Pinchman's: franja superior con teléfono, dirección, horarios y "Order online". Délice: cinta "tous les jours 11h–15h" y una barra de acciones pegada abajo (Reservar / Pedir / Tarjeta regalo). Porem: tarjeta de reserva dentro del hero, chips de confianza.
5. **Elementos gráficos con carácter:** sello circular con texto rotando (Bernice, Pinchman's), botones con sombra desplazada tipo sticker (Apocalypse), máscaras orgánicas sobre fotos (Délice), trama de rombos (Balls), borde ondulado entre secciones (Apocalypse).
6. **Footer tipográfico**, no una lista de links: wordmark enorme, texto monoespaciado, firma discreta.
7. **Navegación mínima:** "Menú ≡" o logo centrado con 4 links; el CTA siempre visible.

## Lo que todas tienen y nosotros no podemos copiar
Fotografía real del local, del equipo y del producto. No la tenemos ni la inventamos. Por eso el diferencial de estas plantillas es **sistema tipográfico + color + motivos gráficos propios del rubro + datos reales**, con espacios de foto opcionales que el cliente completa después.

## Reglas que salen de esto (aplican a todas las plantillas)
- Hero: titular de 12–18 vw en fuente display, una sola acción, franja de datos reales arriba.
- Un solo color de acento saturado + tinta + papel. Grano sutil.
- Un motivo gráfico del rubro dibujado en CSS/SVG (poste de barbería, tablero de cuadros, etc.).
- Cinta de texto en movimiento con los servicios reales (transform, <300 ms de transiciones, respeta `prefers-reduced-motion`).
- Sello giratorio con la acción principal.
- Footer con wordmark gigante.
- Copy corto, con voz; sin cifras, años, premios ni testimonios que no estén en los datos.
