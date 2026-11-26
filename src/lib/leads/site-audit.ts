/**
 * Detector de «web vieja» para leads con página propia. Baja la portada con la red protegida de
 * profile.ts (SSRF, tope de bytes, plazo, redirects acotados) y solo marca señales verificables,
 * cada una con su evidencia textual. El HTML es dato no confiable: se buscan patrones, nunca se
 * ejecuta ni se obedece lo que diga.
 */
import { fetchOnce, MAX_REDIRECTS, safeUrl, type Raw } from "./profile";

export const AUDIT_MAX_BYTES = 2 * 1024 * 1024;
export const AUDIT_TIMEOUT_MS = 8000;
/** HTML de portada desde el que la página se considera muy pesada (sin contar imágenes ni scripts externos). */
export const HEAVY_HTML_BYTES = 1.5 * 1024 * 1024;

export const AUDIT_SIGNALS = {
  site_down: { points: 80, label: "La web no responde" },
  parked: { points: 80, label: "Dominio estacionado, suspendido o sin sitio" },
  https_broken: { points: 25, label: "HTTPS roto" },
  no_https: { points: 20, label: "Sin HTTPS" },
  no_viewport: { points: 25, label: "No adaptada a celular (sin meta viewport)" },
  old_year: { points: 20, label: "Año visible viejo" },
  legacy_tech: { points: 20, label: "Tecnología vieja" },
  free_builder: { points: 15, label: "Subdominio de constructor gratis" },
  no_title: { points: 10, label: "Sin título" },
  heavy_page: { points: 10, label: "Página muy pesada" },
} as const;

export type AuditCode = keyof typeof AUDIT_SIGNALS;
export type AuditSignal = { code: AuditCode; points: number; evidence: string };
export type SiteAudit = {
  url: string;
  final_url: string | null;
  /** 0-100: cuanto más alto, más vieja o rota la web. */
  score: number;
  signals: AuditSignal[];
  /** Sin dato juzgable (URL inválida o bloqueada): no se guarda ninguna señal. */
  error: string | null;
};

const signal = (code: AuditCode, evidence: string): AuditSignal => ({
  code,
  points: AUDIT_SIGNALS[code].points,
  evidence: evidence.replace(/\s+/g, " ").trim().slice(0, 200),
});

export function auditScore(signals: readonly AuditSignal[]): number {
  return Math.min(100, signals.reduce((n, s) => n + s.points, 0));
}

/** Constructores gratis: el sitio vive en un subdominio del proveedor. */
const FREE_BUILDERS = [
  "blogspot.com", "wixsite.com", "weebly.com", "jimdofree.com", "jimdosite.com", "jimdo.com", "webnode.es",
  "webnode.com", "webnode.com.ar", "webnode.page", "wordpress.com", "godaddysites.com", "business.site",
  "mystrikingly.com", "strikingly.com", "site123.me", "negocio.site", "square.site", "ueniweb.com",
  "webcindario.com", "tripod.com", "freehostia.com", "000webhostapp.com", "yolasite.com", "webs.com",
  "wix.com", "carrd.co", "mitiendanube.com",
];

export function freeBuilderOf(url: string): string | null {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (host === "sites.google.com") return "sites.google.com";
  // Blogspot usa dominios por país (blogspot.com.ar).
  if (/\.blogspot\.[a-z.]+$/.test(host)) return "blogspot";
  return FREE_BUILDERS.find((b) => host.endsWith(`.${b}`)) ?? null;
}

const PARKED = [
  /this domain (?:is|may be) for sale/i,
  /buy this domain/i,
  /domain (?:is )?parked/i,
  /parked (?:free|domain)/i,
  /sedoparking|parkingcrew|bodis\.com|afternic|hugedomains|dan\.com\/buy/i,
  /este dominio (?:est[aá] )?(?:en venta|a la venta)|dominio (?:en venta|estacionado)/i,
  /account (?:has been )?suspended|cuenta suspendida|sitio suspendido/i,
  /<title>\s*index of \//i,
  /apache2? (?:ubuntu |debian )?default page|welcome to nginx!|it works!<\/h1>/i,
];
/** Solo en páginas chicas: en una web real «próximamente» puede ser una sección. */
const PLACEHOLDER = /sitio (?:web )?en construcci[oó]n|p[aá]gina en construcci[oó]n|under construction|coming soon/i;

const LEGACY: { re: RegExp; what: string }[] = [
  { re: /<embed\b[^>]*\.swf\b|<object\b[^>]*(?:\.swf\b|shockwave-flash)|application\/x-shockwave-flash/i, what: "Flash (swf)" },
  { re: /<frameset\b/i, what: "<frameset>" },
  { re: /<marquee\b/i, what: "<marquee>" },
  { re: /<font[\s>]/i, what: "<font>" },
];
const JQUERY_1 = /jquery[.-]1\.\d+(?:\.\d+)?(?:\.min)?\.js|\/jquery\/1\.\d+\.\d+\/|jquery(?:\.min)?\.js\?ver=1\.\d+|jQuery v1\.\d+\.\d+/i;

function textOf(html: string): string {
  return html
    .replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Año más reciente junto a ©/copyright. «© 2015-2025» cuenta como 2025. */
export function copyrightYear(html: string, now = new Date()): { year: number; evidence: string } | null {
  const year = now.getUTCFullYear();
  let best: { year: number; evidence: string } | null = null;
  const text = textOf(html.replace(/&copy;|&#169;|&#xa9;/gi, "©"));
  for (const m of text.matchAll(/(?:©|copyright)\s*[^©]{0,60}/gi)) {
    const ys = [...m[0].matchAll(/(?<!\d)((?:19|20)\d{2})(?!\d)/g)].map((x) => Number(x[1])).filter((y) => y >= 1995 && y <= year);
    if (!ys.length) continue;
    const y = Math.max(...ys);
    if (!best || y > best.year) best = { year: y, evidence: m[0].slice(0, 80) };
  }
  return best;
}

export type HtmlFacts = {
  /** URL final tras redirects. */
  finalUrl: string;
  html: string;
  bytes: number;
  truncated: boolean;
};

/** Señales del contenido de la portada. Puro: se testea con fixtures. */
export function auditHtml(f: HtmlFacts, now = new Date()): AuditSignal[] {
  const out: AuditSignal[] = [];
  const { html } = f;

  const parked = PARKED.map((re) => re.exec(html)?.[0]).find(Boolean);
  if (parked) out.push(signal("parked", `La portada dice «${parked}».`));
  else {
    const visible = textOf(html);
    const p = visible.length < 1500 ? PLACEHOLDER.exec(visible)?.[0] : null;
    if (p) out.push(signal("parked", `La portada dice «${p}».`));
  }
  if (html.trim().length < 200 && !parked) {
    out.push(signal("parked", `La portada está vacía (${html.trim().length} caracteres).`));
  }

  if (html.length > 1000 && !/<meta[^>]+name=["']?viewport["']?[^>]*>/i.test(html)) {
    out.push(signal("no_viewport", "El HTML no declara <meta name=\"viewport\">."));
  }

  if (html.length > 200) {
    const t = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
    if (!t || !textOf(t[1]).length) out.push(signal("no_title", t ? "El <title> está vacío." : "La página no tiene <title>."));
  }

  const cy = copyrightYear(html, now);
  if (cy && cy.year <= now.getUTCFullYear() - 3) {
    out.push(signal("old_year", `El pie muestra ${cy.year}: «${cy.evidence}».`));
  }

  const legacy = LEGACY.filter((l) => l.re.test(html)).map((l) => l.what);
  const jq = JQUERY_1.exec(html)?.[0];
  if (jq) legacy.push(`jQuery 1.x (${jq})`);
  if (legacy.length) out.push(signal("legacy_tech", `Usa ${legacy.join(", ")}.`));

  const builder = freeBuilderOf(f.finalUrl);
  if (builder) out.push(signal("free_builder", `El sitio vive en un subdominio de ${builder}.`));

  if (f.truncated || f.bytes >= HEAVY_HTML_BYTES) {
    const kb = Math.round(f.bytes / 1024);
    out.push(signal("heavy_page", f.truncated ? `El HTML de la portada pasa de ${kb} KB.` : `El HTML de la portada pesa ${kb} KB.`));
  }
  return out;
}

const TLS_CODES = new Set([
  "CERT_HAS_EXPIRED", "CERT_NOT_YET_VALID", "ERR_TLS_CERT_ALTNAME_INVALID", "DEPTH_ZERO_SELF_SIGNED_CERT",
  "SELF_SIGNED_CERT_IN_CHAIN", "UNABLE_TO_VERIFY_LEAF_SIGNATURE", "UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
  "UNABLE_TO_GET_ISSUER_CERT", "CERT_UNTRUSTED", "CERT_REVOKED", "EPROTO", "ERR_SSL_WRONG_VERSION_NUMBER",
]);

export function isTlsError(e: unknown): string | null {
  const code = (e as { code?: unknown })?.code;
  if (typeof code === "string" && (TLS_CODES.has(code) || code.startsWith("ERR_SSL_") || code.startsWith("ERR_TLS_"))) return code;
  return null;
}

function errCode(e: unknown): string {
  const code = (e as { code?: unknown })?.code;
  if (typeof code === "string") return code;
  return e instanceof Error ? e.message.slice(0, 60) : "error";
}

type Fetcher = (u: URL) => Promise<Raw>;
type Followed = { raw: Raw; url: URL } | { error: unknown } | { blocked: string };

const limits = { maxBytes: AUDIT_MAX_BYTES, timeoutMs: AUDIT_TIMEOUT_MS };
const defaultFetch: Fetcher = (u) => fetchOnce(u, limits);

async function follow(start: URL, fetcher: Fetcher): Promise<Followed> {
  let u = start;
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    let raw: Raw;
    try {
      raw = await fetcher(u);
    } catch (error) {
      if (error instanceof Error && error.message === "blocked_address") return { blocked: "blocked_address" };
      return { error };
    }
    if (raw.status >= 300 && raw.status < 400 && raw.location) {
      const next = safeUrl(raw.location, u.toString());
      if (!next) return { blocked: "blocked_redirect" };
      u = next;
      continue;
    }
    return { raw, url: u };
  }
  return { error: new Error("too_many_redirects") };
}

/** Revisa la portada de una web propia. `fetcher` se inyecta en tests; por defecto, la red protegida. */
export async function auditSite(rawUrl: string, opts: { fetcher?: Fetcher; now?: Date } = {}): Promise<SiteAudit> {
  const fetcher = opts.fetcher ?? defaultFetch;
  const start = safeUrl(rawUrl);
  if (!start) return { url: rawUrl, final_url: null, score: 0, signals: [], error: "invalid_url" };

  const signals: AuditSignal[] = [];
  let r = await follow(start, fetcher);

  // Falla por https: se prueba http antes de decidir si el problema es el HTTPS o el sitio entero.
  if ("error" in r && start.protocol === "https:") {
    const tls = isTlsError(r.error);
    const code = errCode(r.error);
    const plain = new URL(start.toString());
    plain.protocol = "http:";
    const viaHttp = await follow(plain, fetcher);
    if ("raw" in viaHttp && viaHttp.raw.status < 400) {
      signals.push(
        tls
          ? signal("https_broken", `El certificado HTTPS falla (${tls}); el sitio solo abre por http.`)
          : signal("no_https", `Por https no responde (${code}); el sitio solo abre por http.`),
      );
      r = viaHttp;
    } else if (tls) {
      signals.push(signal("https_broken", `El certificado HTTPS falla (${tls}).`));
    }
  }

  if ("blocked" in r) return { url: rawUrl, final_url: null, score: 0, signals: [], error: r.blocked };
  if ("error" in r) {
    if (!signals.length) signals.push(signal("site_down", `No responde (${errCode(r.error)}).`));
    else signals.push(signal("site_down", `No responde ni por http (${errCode(r.error)}).`));
    return { url: rawUrl, final_url: null, score: auditScore(signals), signals, error: null };
  }

  const { raw, url } = r;
  if (raw.status >= 400 || raw.status < 200) {
    signals.push(signal("site_down", `La portada responde HTTP ${raw.status}.`));
    return { url: rawUrl, final_url: url.toString(), score: auditScore(signals), signals, error: null };
  }

  if (url.protocol === "http:" && !signals.some((s) => s.code === "https_broken" || s.code === "no_https")) {
    const secure = new URL(url.toString());
    secure.protocol = "https:";
    const probe = await follow(secure, fetcher);
    if ("raw" in probe && probe.url.protocol === "https:" && probe.raw.status < 400) {
      // HTTPS existe aunque el enlace cargado sea http: no es un problema del sitio.
    } else if ("error" in probe && isTlsError(probe.error)) {
      signals.push(signal("https_broken", `Abre por http y el HTTPS falla (${isTlsError(probe.error)}).`));
    } else {
      signals.push(signal("no_https", `Abre por http (${url.host}) y no tiene HTTPS que funcione.`));
    }
  }

  signals.push(...auditHtml({ finalUrl: url.toString(), html: raw.html, bytes: raw.bytes, truncated: raw.truncated }, opts.now));
  return { url: rawUrl, final_url: url.toString(), score: auditScore(signals), signals, error: null };
}
