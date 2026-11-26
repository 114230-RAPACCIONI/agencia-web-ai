/** Perfilado de la web de un lead. Todo lo que vuelve de la red es dato no confiable: solo se extraen señales, nunca se ejecuta ni se obedece. */
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";

export const MAX_BYTES = 512 * 1024;
export const TIMEOUT_MS = 8000;
export const MAX_REDIRECTS = 3;

export type Confidence = "verified" | "guess" | "invalid";
export type Signal<T> = { value: T | null; confidence: Confidence };

/** Señales extraídas del HTML de la web del lead. Sin modelo ni API: solo regex sobre dato no confiable. */
export type SiteSignals = {
  schema_markup: Signal<boolean>;
  google_ads: Signal<boolean>;
  meta_pixel: Signal<boolean>;
  incumbent_agency: Signal<{ name: string; url: string }>;
  contact_email: Signal<string>;
};

export type WebProfile = {
  url: string;
  final_url: string | null;
  https: Signal<boolean>;
  responsive: Signal<boolean>;
  response_ms: Signal<number>;
  stale_year: Signal<number>;
  /** Último `lastmod` del sitemap.xml: mejor indicador de actualización que el copyright. */
  sitemap_lastmod: Signal<number>;
  /** robots.txt bloquea rastreadores de IA (GPTBot, ClaudeBot, CCBot…). */
  ai_crawlers_blocked: Signal<boolean>;
  signals: SiteSignals;
  error: string | null;
};

/** IPv4/IPv6 que nunca debemos tocar (loopback, privadas, link-local, metadata, multicast). */
export function isBlockedIp(ip: string): boolean {
  const v = net.isIP(ip);
  if (v === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  if (v === 6) {
    const s = ip.toLowerCase();
    const mapped = s.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isBlockedIp(mapped[1]);
    return (
      s === "::" || s === "::1" ||
      s.startsWith("fc") || s.startsWith("fd") ||
      /^fe[89ab]/.test(s) || s.startsWith("ff") ||
      s.startsWith("::ffff:")
    );
  }
  return true;
}

/** Valida y normaliza la URL de entrada. Solo http(s), sin credenciales, puertos 80/443. */
export function safeUrl(raw: string, base?: string): URL | null {
  let u: URL;
  try {
    u = new URL(raw.trim(), base);
  } catch {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  if (u.username || u.password) return null;
  if (u.port && u.port !== "80" && u.port !== "443") return null;
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return null;
  if (net.isIP(host) && isBlockedIp(host)) return null;
  return u;
}

/** `lookup` que rechaza IPs bloqueadas en el momento de conectar (evita DNS rebinding). */
const guardedLookup: net.LookupFunction = (hostname, options, cb) => {
  dns.lookup(hostname, { ...options, all: true }, (err, addrs) => {
    if (err) return (cb as (e: Error | null, a?: unknown, f?: number) => void)(err);
    const list = Array.isArray(addrs) ? addrs : [{ address: addrs as unknown as string, family: 4 }];
    const ok = list.filter((a) => !isBlockedIp(a.address));
    if (!ok.length) return (cb as (e: Error | null) => void)(new Error("blocked_address"));
    if ((options as { all?: boolean }).all) return (cb as (e: null, a: unknown) => void)(null, ok);
    (cb as (e: null, a: string, f: number) => void)(null, ok[0].address, ok[0].family);
  });
};

export type Raw = {
  status: number;
  location: string | null;
  html: string;
  lastModified: string | null;
  /** Bytes recibidos del cuerpo (hasta el tope). */
  bytes: number;
  /** El cuerpo superó maxBytes y se cortó. */
  truncated: boolean;
};

export type FetchLimits = { maxBytes?: number; timeoutMs?: number };

/**
 * Un GET sin seguir redirecciones, con la red protegida: DNS filtrado contra IPs privadas
 * (también al conectar), sin agente ni proxy, tope de cuerpo y plazo total. Los redirects
 * los sigue quien llama, validando cada `location` con safeUrl.
 */
export function fetchOnce(u: URL, limits: FetchLimits = {}): Promise<Raw> {
  const maxBytes = limits.maxBytes ?? MAX_BYTES;
  const timeoutMs = limits.timeoutMs ?? TIMEOUT_MS;
  return new Promise((resolve, reject) => {
    const lib = u.protocol === "https:" ? https : http;
    let timedOut = false;
    const req = lib.request(
      u,
      {
        method: "GET",
        lookup: guardedLookup,
        timeout: timeoutMs,
        agent: false, // no hereda proxies ni agentes del entorno
        headers: { "user-agent": "Mozilla/5.0 (compatible; AgenciaBot/1.0)", accept: "text/html" },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const location = typeof res.headers.location === "string" ? res.headers.location : null;
        const lastModified = typeof res.headers["last-modified"] === "string" ? res.headers["last-modified"] : null;
        const chunks: Buffer[] = [];
        let size = 0;
        let truncated = false;
        res.on("data", (c: Buffer) => {
          if (truncated) return;
          if (size + c.length > maxBytes) {
            truncated = true;
            chunks.push(c.subarray(0, maxBytes - size));
            size = maxBytes;
            res.destroy();
            return;
          }
          size += c.length;
          chunks.push(c);
        });
        const done = () => {
          clearTimeout(deadline);
          if (timedOut) return reject(new Error("timeout"));
          resolve({ status, location, lastModified, html: Buffer.concat(chunks).toString("utf8"), bytes: size, truncated });
        };
        res.on("end", done);
        res.on("close", done);
        res.on("error", (e) => (truncated ? done() : reject(e)));
      },
    );
    // `timeout` de Node es por inactividad: el plazo total evita un servidor que gotea bytes.
    const deadline = setTimeout(() => {
      timedOut = true;
      req.destroy(new Error("timeout"));
    }, timeoutMs);
    req.on("timeout", () => {
      timedOut = true;
      req.destroy(new Error("timeout"));
    });
    req.on("error", (e) => {
      clearTimeout(deadline);
      reject(e);
    });
    req.end();
  });
}

/** Señales a partir del HTML. Sin DOM: regex acotadas sobre texto no confiable. */
export function analyzeHtml(html: string, lastModified: string | null, now = new Date()) {
  const responsive: Signal<boolean> = /<meta[^>]+name=["']viewport["'][^>]*>/i.test(html)
    ? { value: true, confidence: "verified" }
    : { value: false, confidence: html.length > 1000 ? "verified" : html.length > 200 ? "guess" : "invalid" };

  const year = now.getUTCFullYear();
  let stale: Signal<number> = { value: null, confidence: "invalid" };
  const lm = lastModified ? new Date(lastModified) : null;
  if (lm && !Number.isNaN(lm.getTime()) && lm.getUTCFullYear() <= year) {
    stale = { value: lm.getUTCFullYear(), confidence: "guess" };
  } else {
    const years = [...html.matchAll(/(?:©|&copy;|copyright)[^<]{0,40}?((?:19|20)\d{2})(?!\d)/gi)]
      .map((m) => Number(m[1]))
      .filter((y) => y >= 1995 && y <= year);
    if (years.length) stale = { value: Math.max(...years), confidence: "guess" };
  }
  return { responsive, stale_year: stale };
}

const AGENCY_LABEL =
  /\b(?:powered|built|created|designed|developed|made|run)\s+by\b|hechos? por|diseñad[oa]s? por|desarrollad[oa]s? por|cread[oa]s? por|gestionad[oa]s? por|sitio (?:web )?por/i;
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const BAD_EMAIL_HOSTS = ["example.com", "example.org", "example.net", "sentry.io", "wixpress.com"];

function stripTags(s: string): string {
  return s.replace(/<[^>]*>/g, " ").replace(/&[a-z]+;/gi, " ").replace(/\s+/g, " ").trim();
}

/** Sin HTML juzgable no hay ninguna señal. */
function invalidSignals(): SiteSignals {
  return {
    schema_markup: { value: null, confidence: "invalid" },
    google_ads: { value: null, confidence: "invalid" },
    meta_pixel: { value: null, confidence: "invalid" },
    incumbent_agency: { value: null, confidence: "invalid" },
    contact_email: { value: null, confidence: "invalid" },
  };
}

/**
 * Señales de negocio sobre el HTML ya bajado: schema SEO, píxeles de Google/Meta,
 * la agencia que firma el footer (con su enlace) y un email de contacto publicado.
 * Todo dato no confiable: la agencia solo se registra con etiqueta de atribución explícita,
 * nunca se adivina.
 */
export function extractSignals(html: string, base?: string): SiteSignals {
  if (html.length < 200) return invalidSignals();

  const schema_markup: Signal<boolean> = {
    value: /<script[^>]*type=["']application\/ld\+json["']/i.test(html) || /\sitemscope(?:\s|>)/i.test(html),
    confidence: "verified",
  };
  const google_ads: Signal<boolean> = {
    value: /googletagmanager\.com|googleadservices\.com|googlesyndication\.com|\bgtag\s*\(/i.test(html),
    confidence: "verified",
  };
  const meta_pixel: Signal<boolean> = {
    value: /connect\.facebook\.net|\bfbq\s*\(/i.test(html),
    confidence: "verified",
  };

  let incumbent_agency: SiteSignals["incumbent_agency"] = { value: null, confidence: "invalid" };
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]{0,160}?)<\/a>/gi)) {
    const label = stripTags(m[2] ?? "");
    if (label.length < 4 || label.length > 80 || !AGENCY_LABEL.test(label)) continue;
    const href = safeUrl(m[1] ?? "", base);
    if (!href) continue;
    incumbent_agency = { value: { name: label, url: href.toString() }, confidence: "verified" };
    break;
  }

  let contact_email: SiteSignals["contact_email"] = { value: null, confidence: "invalid" };
  const mailto = /mailto:([^\s"'?#]+)/i.exec(html)?.[1];
  const candidate = mailto ?? html.match(EMAIL_RE)?.[0];
  if (candidate) {
    let decoded = candidate;
    try {
      decoded = decodeURIComponent(candidate);
    } catch {
      /* el href venía sin escapar: se usa tal cual */
    }
    const email = decoded.trim().toLowerCase();
    const host = email.split("@")[1] ?? "";
    if (EMAIL_RE.test(email) && !BAD_EMAIL_HOSTS.some((h) => host.endsWith(h))) {
      contact_email = { value: email, confidence: mailto ? "verified" : "guess" };
    }
  }

  return { schema_markup, google_ads, meta_pixel, incumbent_agency, contact_email };
}

/** Agentes de IA que rastrean la web para modelos. */
export const AI_CRAWLERS = [
  "gptbot", "chatgpt-user", "oai-searchbot", "claudebot", "anthropic-ai", "claude-web",
  "ccbot", "perplexitybot", "perplexity-user", "google-extended", "bytespider", "meta-externalagent",
] as const;

/**
 * ¿El robots.txt bloquea rastreadores de IA? Parser por líneas: un `Disallow: /`
 * bajo un user-agent de la lista cuenta como bloqueo. Archivo ausente o vacío: sin dato.
 */
export function analyzeRobots(txt: string | null): Signal<boolean> {
  if (typeof txt !== "string" || !txt.trim()) return { value: null, confidence: "invalid" };
  let agents: string[] = [];
  let hasDirective = false;
  let blocked = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) {
      agents = [];
      hasDirective = false;
      continue;
    }
    const m = /^([^:]+):\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1].trim().toLowerCase();
    const val = m[2].trim();
    if (key === "user-agent") {
      if (hasDirective) {
        agents = [];
        hasDirective = false;
      }
      agents.push(val.toLowerCase());
      continue;
    }
    hasDirective = true;
    if (key === "disallow" && val === "/") {
      blocked ||= agents.some((a) => (AI_CRAWLERS as readonly string[]).includes(a));
    }
  }
  return { value: blocked, confidence: "verified" };
}

/** Último `lastmod` del sitemap como año. Estructura XML y extracción determinística: verified como el viewport. */
export function analyzeSitemap(xml: string | null, now = new Date()): Signal<number> {
  if (typeof xml !== "string" || !xml.includes("<")) return { value: null, confidence: "invalid" };
  const year = now.getUTCFullYear();
  const years = [...xml.matchAll(/<lastmod>\s*((?:19|20)\d{2})/gi)]
    .map((m) => Number(m[1]))
    .filter((y) => y >= 1995 && y <= year);
  if (!years.length) return { value: null, confidence: "invalid" };
  return { value: Math.max(...years), confidence: "verified" };
}

export async function profileWebsite(rawUrl: string): Promise<WebProfile> {
  const empty = (url: string, error: string): WebProfile => ({
    url,
    final_url: null,
    https: { value: null, confidence: "invalid" },
    responsive: { value: null, confidence: "invalid" },
    response_ms: { value: null, confidence: "invalid" },
    stale_year: { value: null, confidence: "invalid" },
    sitemap_lastmod: { value: null, confidence: "invalid" },
    ai_crawlers_blocked: { value: null, confidence: "invalid" },
    signals: invalidSignals(),
    error,
  });

  let u = safeUrl(rawUrl);
  if (!u) return empty(rawUrl, "invalid_url");
  const started = Date.now();
  try {
    for (let i = 0; i <= MAX_REDIRECTS; i++) {
      const r = await fetchOnce(u);
      if (r.status >= 300 && r.status < 400 && r.location) {
        const next = safeUrl(r.location, u.toString());
        if (!next) return empty(rawUrl, "blocked_redirect");
        u = next;
        continue;
      }
      if (r.status < 200 || r.status >= 300) return empty(rawUrl, `http_${r.status}`);
      const ms = Date.now() - started;
      // Dos requests extra, gratis y con la misma red protegida: robots.txt y sitemap.xml.
      const base = u.toString();
      const fetchText = async (path: string): Promise<string | null> => {
        const target = safeUrl(path, base);
        if (!target) return null;
        try {
          const res = await fetchOnce(target);
          return res.status >= 200 && res.status < 300 ? res.html : null;
        } catch {
          return null;
        }
      };
      const [robots, sitemap] = await Promise.all([fetchText("/robots.txt"), fetchText("/sitemap.xml")]);
      return {
        url: rawUrl,
        final_url: base,
        https: { value: u.protocol === "https:", confidence: "verified" },
        response_ms: { value: ms, confidence: "verified" },
        ...analyzeHtml(r.html, r.lastModified),
        sitemap_lastmod: analyzeSitemap(sitemap),
        ai_crawlers_blocked: analyzeRobots(robots),
        signals: extractSignals(r.html, base),
        error: null,
      };
    }
    return empty(rawUrl, "too_many_redirects");
  } catch (e) {
    return empty(rawUrl, e instanceof Error ? e.message.slice(0, 80) : "error");
  }
}
