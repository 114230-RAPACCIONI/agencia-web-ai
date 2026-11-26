/**
 * El sitio estático de las demos (Cloudflare Pages). Cada demo publicada tiene un link fijo,
 * `<DEMOS_SITE_URL>/<public_slug>/`, que existe recién cuando `npm run demos:subir` la sube.
 * `live_slug` es lo que está subido: lo escribe solo ese comando.
 */

export const SLUG_RE = /^[A-Za-z0-9_-]{22}$/;
export const DEPLOY_CMD = "npm run demos:subir";
/** Donde `npm run demos:ver` sirve el sitio exportado en local. */
export const LOCAL_SITE_URL = "http://localhost:8788";
/**
 * Con `output: "export"` Next exige al menos una ruta por segmento dinámico. Si no queda ninguna demo online
 * se arma esta página (no cumple SLUG_RE, así que nunca choca con un link) y el comando la borra antes de subir.
 */
export const EMPTY_SLUG = "_vacio";

export type SiteDemo = {
  status: string;
  public_slug: string | null;
  live_slug: string | null;
  expires_at: string | null;
};

/**
 * - `en_la_web`: el link anda.
 * - `falta_subir`: publicada y vigente, pero el link todavía no está online (o cambió).
 * - `falta_bajar`: revocada o vencida que sigue online hasta la próxima subida.
 * - `fuera`: ni debe estar ni está.
 */
export type SiteState = "en_la_web" | "falta_subir" | "falta_bajar" | "fuera";

export function shouldBeOnline(d: SiteDemo, now: number): boolean {
  if (d.status !== "published" || !d.public_slug) return false;
  if (!d.expires_at) return true;
  const exp = Date.parse(d.expires_at);
  return Number.isNaN(exp) || exp > now;
}

export function siteState(d: SiteDemo, now: number): SiteState {
  if (shouldBeOnline(d, now)) return d.live_slug === d.public_slug ? "en_la_web" : "falta_subir";
  return d.live_slug ? "falta_bajar" : "fuera";
}

export const SITE_TEXT: Record<SiteState, { label: string; detail: string }> = {
  en_la_web: { label: "En la web", detail: "El link anda." },
  falta_subir: { label: "Falta subir", detail: `El link todavía no anda. Corré ${DEPLOY_CMD} para subirla.` },
  falta_bajar: { label: "Falta bajar", detail: `Sigue online hasta que corras ${DEPLOY_CMD}.` },
  fuera: { label: "Fuera de la web", detail: "No está online." },
};

/** Base del sitio sin barra final. En local, sin configurar, es la de `npm run demos:ver`. */
export function siteBase(env: Record<string, string | undefined> = process.env): string | null {
  const raw = env.DEMOS_SITE_URL?.trim();
  if (!raw) return env.NODE_ENV === "production" ? null : LOCAL_SITE_URL;
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.href.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

export function demoLink(slug: string, base: string | null = siteBase()): string | null {
  return base && SLUG_RE.test(slug) ? `${base}/${slug}/` : null;
}

export type DeployRow = SiteDemo & { id: string };

/**
 * Qué sube una corrida: las publicadas y vigentes que se pueden mostrar. Después de subir,
 * `live_slug` queda igual a `public_slug` en las incluidas y vacío en las que tenían uno y ya no.
 */
export function planDeploy<T extends DeployRow>(rows: readonly T[], now: number, renderable: (d: T) => boolean) {
  const include: T[] = [];
  const broken: T[] = [];
  for (const d of rows) {
    if (!shouldBeOnline(d, now)) continue;
    if (renderable(d)) include.push(d);
    else broken.push(d);
  }
  const kept = new Set(include.map((d) => d.id));
  const takeDown = rows.filter((d) => d.live_slug && !kept.has(d.id));
  return { include, broken, takeDown };
}

/** Cuántas demos esperan una subida (para subir o para bajar). */
export function pendingDeploy(rows: readonly SiteDemo[], now: number): { up: number; down: number } {
  let up = 0;
  let down = 0;
  for (const d of rows) {
    const s = siteState(d, now);
    if (s === "falta_subir") up++;
    else if (s === "falta_bajar") down++;
  }
  return { up, down };
}
