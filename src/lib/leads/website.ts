/** ¿El negocio tiene página propia? Redes, link-in-bio, mensajería y portales no cuentan: para vender una web, eso es «sin página». */

export type WebPresence = "none" | "social_only" | "own";

/** Dominios base que no son una web propia. Se aceptan subdominios (m., www., es-la.) y variantes de país (.com.ar). */
const NOT_OWN = [
  // Redes sociales
  "instagram.com", "facebook.com", "fb.com", "fb.me", "tiktok.com", "twitter.com", "x.com", "threads.net",
  "youtube.com", "youtu.be", "linkedin.com", "pinterest.com", "flickr.com", "vimeo.com",
  // Link-in-bio
  "linktr.ee", "linktree.com", "beacons.ai", "bio.link", "lnk.bio", "taplink.cc", "campsite.bio", "solo.to", "msha.ke", "linkin.bio", "allmylinks.com",
  // Mensajería
  "wa.me", "whatsapp.com", "t.me", "telegram.me", "m.me",
  // Mapas, fotos y acortadores (no son una página del negocio)
  "goo.gl", "g.page", "maps.google.com", "bit.ly", "cutt.ly", "tinyurl.com",
  // Portales y marketplaces: la ficha es del portal, no del negocio
  "booking.com", "airbnb.com", "tripadvisor.com", "despegar.com", "mercadolibre.com", "pedidosya.com", "rappi.com", "argenprop.com", "zonaprop.com",
] as const;

/** Rutas de Google que son mapas o fichas, no sitios (sites.google.com sí es un sitio, de constructor gratis). */
const GOOGLE_NOT_OWN_PATH = /^\/(maps|search)\b/;

function hostOf(raw: string): { host: string; path: string } | null {
  const s = raw.trim();
  if (!s || /\s/.test(s)) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    const host = u.hostname.toLowerCase().replace(/\.$/, "");
    if (!host.includes(".")) return null;
    return { host, path: u.pathname };
  } catch {
    return null;
  }
}

function matchesBase(host: string, base: string): boolean {
  if (host === base || host.endsWith(`.${base}`)) return true;
  // Variante de país: facebook.com.ar, booking.com.br, airbnb.com.ar.
  const cc = /\.[a-z]{2}$/.exec(host)?.[0];
  if (!cc) return false;
  const withCc = `${base}${cc}`;
  return host === withCc || host.endsWith(`.${withCc}`);
}

/** Clasifica un enlace suelto: «social» es cualquier enlace que no es web propia (redes, portales, organismos). Null si no es una URL usable. */
export function linkKind(raw: string | null | undefined): "social" | "own" | null {
  if (typeof raw !== "string") return null;
  const h = hostOf(raw);
  if (!h) return null;
  if (NOT_OWN.some((b) => matchesBase(h.host, b))) return "social";
  if (/^(www\.)?google\.[a-z.]+$/.test(h.host) && GOOGLE_NOT_OWN_PATH.test(h.path)) return "social";
  // Un sitio de gobierno (municipio, ministerio) no es la página del negocio.
  if (/\.(gov|gob)(\.[a-z]{2})?$/.test(h.host)) return "social";
  return "own";
}

/** Sin enlaces válidos: none. Solo redes o link-in-bio: social_only. Con al menos un sitio propio: own. */
export function classifyWebsite(urls: readonly (string | null | undefined)[] | string | null | undefined): WebPresence {
  const list = Array.isArray(urls) ? urls : [urls as string | null | undefined];
  let social = false;
  for (const u of list) {
    const k = linkKind(u);
    if (k === "own") return "own";
    if (k === "social") social = true;
  }
  return social ? "social_only" : "none";
}

/** Primer enlace que es una web propia, tal como vino. */
export function firstOwnWebsite(urls: readonly (string | null | undefined)[]): string | null {
  return urls.find((u): u is string => linkKind(u) === "own") ?? null;
}

export function presenceLabel(p: WebPresence): string {
  return p === "own" ? "Sí" : p === "social_only" ? "Solo redes" : "No";
}
