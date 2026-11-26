import localFont from "next/font/local";

/**
 * Fuente del panel. Se carga desde las pantallas del panel y no desde el layout raíz, para que
 * las demos públicas (/d/[token]) no la precarguen. Eje de ancho 62–125 %: nombres y marca angostos.
 */
export const panelFont = localFont({
  src: "../../app/fonts/Archivo-latin.woff2",
  variable: "--font-archivo-panel",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
  fallback: ["system-ui", "Arial", "sans-serif"],
});
