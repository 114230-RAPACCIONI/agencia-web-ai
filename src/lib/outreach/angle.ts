/**
 * Ángulo del primer mensaje: una línea concreta sobre la web actual del lead, solo con señales
 * verificadas por el perfilador (ver .claude/skills/prospecting/references/angles.md).
 * Sin señal verificada no hay línea: el mensaje queda como estaba.
 */
import { webSignalsFrom } from "@/lib/leads/score";

export const ANGLE_CODES = ["responsive", "https", "stale", "advertising"] as const;
export type AngleCode = (typeof ANGLE_CODES)[number];
export type Angle = { code: AngleCode; line: string };

/** Año del último `lastmod` del sitemap, solo si está verificado. */
function sitemapYear(data: unknown): number | null {
  if (!data || typeof data !== "object") return null;
  const s = (data as Record<string, unknown>).sitemap_lastmod;
  if (!s || typeof s !== "object") return null;
  const { value, confidence } = s as { value?: unknown; confidence?: unknown };
  return confidence === "verified" && typeof value === "number" && Number.isInteger(value) ? value : null;
}

/**
 * Elige un solo ángulo, el más fuerte primero: problema que el dueño puede comprobar en su celular,
 * después seguridad, abandono y por último presupuesto en publicidad.
 */
export function angleFor(hasWebsite: boolean | null, research: unknown, now = new Date()): Angle | null {
  if (hasWebsite !== true) return null;
  const web = webSignalsFrom(research);
  if (!web) return null;
  if (web.responsive === false) {
    return { code: "responsive", line: "Vi que su sitio no está adaptado al celular, y la mayoría de sus clientes entran por ahí." };
  }
  if (web.https === false) {
    return { code: "https", line: "Vi que su sitio abre sin HTTPS: hoy los navegadores lo marcan como no seguro." };
  }
  const year = sitemapYear(research);
  if (web.stale_site === true && year && year <= now.getFullYear() - 3) {
    return { code: "stale", line: `La última actualización que registra su sitio es de ${year}.` };
  }
  if (web.advertising === true) {
    return { code: "advertising", line: "Vi que invierten en publicidad: una página pensada para convertir hace que ese gasto rinda más." };
  }
  return null;
}
