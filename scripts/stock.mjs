#!/usr/bin/env node
// Busca y descarga fotos y videos de ambiente desde la API oficial de Pexels y guarda el crédito.
// Uso de línea de comandos; no es código de la app. Sin dependencias. Node 22+.
//
//   node scripts/stock.mjs search "<consulta>" [--type photo|video] [--orientation landscape|portrait|square]
//                                              [--limit 8] [--min-width 1600] [--json]
//   node scripts/stock.mjs get photo:<id> | video:<id> [--to public/stock/<rubro>] [--name <archivo>] [--max-mb 30] [--res 1080]
//   node scripts/stock.mjs credits [--to public/stock/<rubro>]
//
// Clave: PEXELS_API_KEY en el entorno o en .env.local (gratis en pexels.com/api). Nunca se imprime.
// Política: solo ambiente y texturas. No se presenta una foto de stock como foto del local, el equipo o el producto de un negocio.
import { createWriteStream, existsSync, mkdirSync, readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const API = "https://api.pexels.com";
const UA = "agencia-web-ai/0.1 (uso interno)";
const TIMEOUT_MS = 30_000;
const RETRIES = 2;
const log = (event, data = {}) => console.error(JSON.stringify({ at: new Date().toISOString(), event, ...data }));

/** @param {Record<string, string | undefined>} [env] */
export function loadKey(env = process.env, cwd = process.cwd()) {
  if (env.PEXELS_API_KEY) return env.PEXELS_API_KEY.trim();
  const f = join(cwd, ".env.local");
  if (!existsSync(f)) return null;
  const m = readFileSync(f, "utf8").match(/^PEXELS_API_KEY=(.*)$/m);
  return m ? m[1].trim().replace(/^["']|["']$/g, "") || null : null;
}

export function parseArgs(argv) {
  const pos = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) flags[k] = true;
      else {
        flags[k] = next;
        i++;
      }
    } else pos.push(a);
  }
  return { pos, flags };
}

/** Solo se descarga de hosts de Pexels y por https. */
export function allowedUrl(u) {
  try {
    const x = new URL(u);
    return x.protocol === "https:" && (x.hostname === "pexels.com" || x.hostname.endsWith(".pexels.com"));
  } catch {
    return false;
  }
}

/** Elige el mp4 más cercano a la resolución pedida (por el lado corto) sin pasarse del tope. */
export function pickVideoFile(files, res = 1080) {
  const mp4 = (files ?? []).filter((f) => f.file_type === "video/mp4" && f.link && allowedUrl(f.link));
  const short = (f) => Math.min(f.width ?? 0, f.height ?? 0);
  const fit = mp4.filter((f) => short(f) <= res).sort((a, b) => short(b) - short(a));
  return fit[0] ?? mp4.sort((a, b) => short(a) - short(b))[0] ?? null;
}

export function creditLine(kind, item) {
  const who = kind === "video" ? item.user : { name: item.photographer, url: item.photographer_url };
  return `${kind === "video" ? "Video" : "Foto"} de ${who?.name ?? "autor desconocido"} en Pexels (${item.url})`;
}

async function api(path, key) {
  let last;
  for (let i = 0; i <= RETRIES; i++) {
    try {
      const res = await fetch(`${API}${path}`, {
        headers: { Authorization: key, "User-Agent": UA },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (res.status === 429) {
        log("rate_limited", { path, remaining: res.headers.get("x-ratelimit-remaining") });
        throw new Error("Pexels limitó los pedidos (429). Esperá y probá de nuevo.");
      }
      if (res.status === 401 || res.status === 403) throw new Error("Pexels rechazó la clave. Revisá PEXELS_API_KEY.");
      if (!res.ok) throw new Error(`Pexels respondió ${res.status}.`);
      return await res.json();
    } catch (e) {
      last = e;
      if (/rechazó|limitó/.test(String(e.message))) break;
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
  throw last;
}

async function search(key, query, flags) {
  const type = flags.type === "video" ? "video" : "photo";
  const limit = Math.min(Math.max(parseInt(flags.limit ?? "8", 10) || 8, 1), 40);
  const minW = parseInt(flags["min-width"] ?? "1600", 10) || 0;
  const q = new URLSearchParams({ query, per_page: String(limit), ...(flags.orientation ? { orientation: String(flags.orientation) } : {}) });
  const data = await api(type === "video" ? `/videos/search?${q}` : `/v1/search?${q}`, key);
  const items = (type === "video" ? data.videos : data.photos) ?? [];
  const rows = items
    .filter((it) => (it.width ?? 0) >= minW)
    .map((it) => ({
      ref: `${type}:${it.id}`,
      size: `${it.width}x${it.height}`,
      ...(type === "video" ? { seconds: it.duration } : {}),
      credit: creditLine(type, it),
      alt: it.alt || "",
      preview: type === "video" ? it.image : it.src?.medium,
    }));
  if (flags.json) console.log(JSON.stringify(rows, null, 2));
  else if (!rows.length) console.log("Sin resultados con esos filtros.");
  else rows.forEach((r) => console.log(`${r.ref}  ${r.size}${r.seconds ? `  ${r.seconds}s` : ""}  ${r.alt.slice(0, 70)}\n    ${r.credit}`));
}

async function download(url, dest, maxBytes) {
  if (!allowedUrl(url)) throw new Error("URL fuera de Pexels: no se descarga.");
  const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(120_000) });
  if (!res.ok || !res.body) throw new Error(`La descarga falló (${res.status}).`);
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len && len > maxBytes) throw new Error(`El archivo pesa ${(len / 1048576).toFixed(1)} MB y el tope es ${(maxBytes / 1048576).toFixed(0)} MB.`);
  try {
    await pipeline(Readable.fromWeb(res.body), createWriteStream(dest));
  } catch (e) {
    if (existsSync(dest)) unlinkSync(dest);
    throw e;
  }
}

function readCredits(dir) {
  const f = join(dir, "CREDITS.json");
  try {
    return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : [];
  } catch {
    return [];
  }
}

async function get(key, ref, flags) {
  const m = /^(photo|video):(\d+)$/.exec(ref ?? "");
  if (!m) throw new Error('Usá photo:<id> o video:<id>, por ejemplo photo:1234.');
  const [, kind, id] = m;
  const dir = resolve(String(flags.to ?? "public/stock"));
  mkdirSync(dir, { recursive: true });
  const maxBytes = (parseFloat(flags["max-mb"] ?? "30") || 30) * 1048576;
  const item = await api(kind === "video" ? `/videos/videos/${id}` : `/v1/photos/${id}`, key);
  let url;
  let ext;
  if (kind === "video") {
    const f = pickVideoFile(item.video_files, parseInt(flags.res ?? "1080", 10) || 1080);
    if (!f) throw new Error("El video no tiene un mp4 descargable.");
    url = f.link;
    ext = "mp4";
  } else {
    url = item.src?.large2x ?? item.src?.large ?? item.src?.original;
    ext = "jpg";
  }
  const name = basename(String(flags.name ?? `${kind}-${id}`)).replace(/[^\w.-]/g, "-").replace(/\.\w+$/, "") + `.${ext}`;
  const dest = join(dir, name);
  if (existsSync(dest) && !flags.force) {
    log("exists", { file: dest });
  } else {
    await download(url, dest, maxBytes);
    log("downloaded", { file: dest, ref });
  }
  const credits = readCredits(dir).filter((c) => c.file !== name);
  credits.push({ file: name, ref, license: "Pexels License", credit: creditLine(kind, item), source: item.url, at: new Date().toISOString() });
  writeFileSync(join(dir, "CREDITS.json"), JSON.stringify(credits, null, 2) + "\n");
  console.log(`${dest}\n${creditLine(kind, item)}`);
}

async function main() {
  const { pos, flags } = parseArgs(process.argv.slice(2));
  const [cmd, arg] = pos;
  if (cmd === "credits") {
    const dir = resolve(String(flags.to ?? "public/stock"));
    readCredits(dir).forEach((c) => console.log(`${c.file}: ${c.credit}`));
    return;
  }
  if (!["search", "get"].includes(cmd) || !arg) {
    console.log("Uso: node scripts/stock.mjs search \"<consulta>\" | get photo:<id>|video:<id> | credits   (ver el encabezado del archivo)");
    process.exit(cmd ? 1 : 0);
  }
  const key = loadKey();
  if (!key) {
    console.error("Falta PEXELS_API_KEY (entorno o .env.local). Clave gratis en https://www.pexels.com/api/");
    process.exit(1);
  }
  await (cmd === "search" ? search(key, pos.slice(1).join(" "), flags) : get(key, arg, flags));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().catch((e) => {
    console.error(`Error: ${e.message}`);
    process.exit(1);
  });
}
