# Flujo obligatorio para crear o cambiar una plantilla de demo

> **Demos nuevas: `docs/DEMO_A_MEDIDA.md`.** Este flujo queda para tocar las plantillas viejas, que ya no se asignan a demos nuevas.

Se aplica cada vez que se toca una plantilla de `src/components/demo/`. Los rubros sin plantilla **no** pasan por este flujo: los resuelve el motor generativo (lane `generated`, ver `DEMO_REGISTRY.md`). Lo que sí se verifica a mano es el motor mismo y su biblioteca de piezas. Los comandos son skills de Claude Code (`/impeccable <comando> <archivo>`); no corren dentro de la app. **Ningún paso se saltea ni se reemplaza por criterio propio**: si falta un insumo, se detiene el trabajo y se avisa al admin.

## Insumos que se leen COMPLETOS antes de diseñar
1. `docs/DEMO_REGISTRY.md`: qué hay hecho, qué firmas están ocupadas, reglas de variación.
2. `docs/DEMO_ANTIPATRONES.md`: qué delata una demo hecha con IA. Es lista de prohibiciones.
3. `docs/taste/research-landings.md` y `docs/DESIGN_REFERENCES.md`: qué hace buenas a las landings y dónde buscar.
4. `docs/taste/rubro-<id>.md` del rubro. **Si no existe, se crea primero** (referencias reales con URL, qué se copia, qué se descarta, plan de imágenes) y se muestra al admin.
5. `docs/ui-prompts/`: `README.md`, `PRESELECCION.md`, `componentes-animados.md` y el archivo del rubro si existe. Se decide qué pieza va en qué sección y se anota en el `rubro-<id>.md`.
6. Skill `design-taste-frontend`: `references/imagery.md`, `tells.md`, `copy.md`, `type.md`, `colour.md`, `layout.md`, `motion.md`.
7. Datos del lead (nombre, rubro, dirección, teléfono, horarios, redes). Nada se inventa.

## Pasos
1. **Registro**: confirmar que el rubro no tiene plantilla o que la variación elegida es nueva.
2. **Referencias**: correr `/taste <url>` sobre 2 o 3 sitios reales del rubro. Guardar en `docs/taste/`.
3. **Dirección**: `/impeccable shape <plantilla>`. Modo *Persuade*: manda el negocio del lead, no el estilo del panel.
4. **Imágenes** (ver política abajo) antes de maquetar. Una demo sin plan de imágenes no se construye.
5. **Construir** con el kit de `src/components/demo/kit/` y fuentes propias del rubro (literales en `next/font/local`).
6. **Evaluar**: `/impeccable critique` y `/impeccable audit`. Pasar la lista de `DEMO_ANTIPATRONES.md`.
7. **Refinar**, solo lo que salió en 6: `layout`, `typeset`, `adapt`, `harden`, `clarify`; `colorize`/`bolder`/`quieter` uno solo; `animate`/`delight` solo si la referencia lo pide.
8. **Cierre**: `/impeccable polish` y `impeccable detect --json <archivos>`.
9. **Verificar en pantalla** (Playwright, escritorio 1200 y móvil 390) cada sección. Sin captura no está terminado.
10. `npm run lint`, `typecheck`, `test`, `build`. Registrar la fila en `DEMO_REGISTRY.md` y el `rubro-<id>.md` en el mismo cambio.

## Publicar y mandar
1. En el panel: pedir la aprobación, aprobar y publicar. La demo recibe su link fijo (`<DEMOS_SITE_URL>/<slug>/`), que todavía no anda: queda en "Falta subir".
2. `npm run demos:subir` arma el sitio estático y lo sube a Cloudflare Pages (`docs/DEPLOYMENT.md`). En local, `npm run demos:subir -- --local` y `npm run demos:ver` (`http://localhost:8788`).
3. Abrir el link en el celular y revisar la vista previa en WhatsApp. Con la demo "En la web", el botón Mandar se habilita.
- Renovar el link cambia el slug: hay que volver a subir antes de mandar. Revocar, o que venza, la deja en "Falta bajar" hasta la próxima subida.
## Política de imágenes
- **Fotos del negocio** (local, equipo, producto, platos, habitaciones): solo las que el negocio entregue o que el admin suba para el link privado. Nunca generadas ni de stock presentadas como suyas.
- **Ambiente** (luz, texturas, vapor, cielo, loops de fondo): generado con `higgsfield-generate` o banco curado (Unsplash/Pexels, sin atribución obligatoria) o `assets.mjs` del skill de diseño. Registrar origen y licencia.
- Sin fotos del negocio queda un espacio reservado pensado como parte del diseño, no una caja gris.
- Tope de créditos de generación por demo: el que fije el admin en `DEMO_REGISTRY.md`.

Reglas: no inventar datos, testimonios ni resultados; el texto viene del lead o del import validado.

## Reglas del motor generativo (de ui-ux-pro-max)
- Narrativa por capítulos: portada con gancho, capítulos, cierre con contacto. Indicador de progreso.
- Máximo 1 sección fija (pin). Parallax solo en capas decorativas, nunca sobre texto. 1 o 2 elementos animados por pantalla.
- Solo `transform` y `opacity`; menos de 300 ms salvo scrub ligado al scroll; pausa fuera de pantalla.
- Con `prefers-reduced-motion` cada capítulo se muestra en su estado final, legible, sin parallax ni scrub. El orden del DOM cuenta la historia completa sin efectos.
- Contraste mínimo 4.5:1 (lo valida `parseDesignSpec`), botones de 44 px, espacio reservado contra saltos de layout.
