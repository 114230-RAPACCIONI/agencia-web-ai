#!/usr/bin/env node
// Arma el sitio estático de las demos publicadas (sitio-demos/) y lo sube a Cloudflare Pages. Uso de línea
// de comandos, no es código de la app. Node 22.18+ (type stripping) y wrangler (dev).
//
//   npm run demos:subir                 Base de producción y Cloudflare, con las claves de .env.demos.
//   npm run demos:subir -- --dry-run    Arma el sitio sin subirlo ni escribir en la base.
//   npm run demos:subir -- --local      Base local (.env.local) y sin Cloudflare: lo armado queda en
//                                       sitio-demos/out y se mira con `npm run demos:ver` (localhost:8788).
//   --json                              Resumen en JSON.
//
// .env.demos (fuera de git): NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY,
// DEMOS_SITE_URL, CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID y CF_PAGES_PROJECT. Nunca se imprimen.
//
// Sube solo las demos publicadas y vigentes que se pueden mostrar. Al terminar, `live_slug` queda igual a
// `public_slug` en las subidas y vacío en las que se bajaron: con eso el panel sabe qué links andan.
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { CUSTOM_PAGE_METAS } from "../src/components/demo/custom/metas";
import { parseDesignSpec } from "../src/lib/demos/design-spec";
import { EMPTY_SLUG, LOCAL_SITE_URL, SLUG_RE, planDeploy, siteBase } from "../src/lib/demos/site";
import { templateById } from "../src/lib/demos/templates";
import { isLocalSupabaseUrl } from "./import-overture.mjs";
import { parseArgs } from "./stock.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = join(ROOT, "sitio-demos");
const OUT = join(SITE, "out");
const BIN = join(ROOT, "node_modules", ".bin");
const BUILD_TIMEOUT_S = 600;
const DEPLOY_TIMEOUT_S = 300;
const DEPLOY_RETRIES = 2;
const log = (event, data = {}) => console.error(JSON.stringify({ at: new Date().toISOString(), event, ...data }));

/** Lee un archivo KEY=valor sin pisar lo que ya está en el entorno. Nunca imprime valores. */
export function readEnvFile(file, env = {}) {
  if (!existsSync(file)) return env;
  const out = { ...env };
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m && out[m[1]] === undefined) out[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

/** Qué hace falta según el modo. Devuelve { error } con un mensaje para el usuario si algo falta. */
export function checkEnv(env, { local }) {
  const need = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY"];
  if (!local) need.push("DEMOS_SITE_URL", "CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID", "CF_PAGES_PROJECT");
  const missing = need.filter((k) => !env[k]);
  if (missing.length) return { error: `Faltan ${missing.join(", ")} (${local ? ".env.local" : ".env.demos"}).` };
  const isLocal = isLocalSupabaseUrl(env.NEXT_PUBLIC_SUPABASE_URL);
  if (local && !isLocal) return { error: "Con --local la URL de Supabase tiene que ser local." };
  if (!local && isLocal) return { error: "La URL de Supabase es local: para probar en local usá --local." };
  const base = siteBase({ ...env, DEMOS_SITE_URL: local ? LOCAL_SITE_URL : env.DEMOS_SITE_URL, NODE_ENV: "production" });
  if (!base) return { error: "DEMOS_SITE_URL no es una URL válida." };
  if (!local && !/^[a-z0-9][a-z0-9-]{0,57}$/.test(env.CF_PAGES_PROJECT)) return { error: "CF_PAGES_PROJECT no es un nombre de proyecto de Pages válido." };
  return { base };
}

/** Lo mismo que elige DemoRenderer: si no se puede mostrar, no se sube una página rota. */
export function canRender(d, pages = CUSTOM_PAGE_METAS) {
  if (d.custom_page) return pages.some((p) => p.key === d.custom_page);
  if (!d.template && d.design_spec) return parseDesignSpec(d.design_spec).ok;
  return !!templateById(d.template);
}

/** Lo que va a .data/demos.json: solo lo que se muestra, nada del prospecto fuera de la demo aprobada. */
export function toSiteRow(d) {
  if (!SLUG_RE.test(d.public_slug ?? "")) throw new Error(`Demo ${d.id} con link inválido.`);
  return { slug: d.public_slug, template: d.template, content: d.content, design_spec: d.design_spec, custom_page: d.custom_page };
}

/** Las fotos de las demos que van: las de plantillas (cafe, pilates…) y las de cada página a medida incluida. */
export function assetDirs(publicDir, rows) {
  const base = join(publicDir, "demo-assets");
  if (!existsSync(base)) return [];
  const custom = new Set(rows.map((r) => r.custom_page).filter(Boolean));
  const dirs = [];
  for (const name of readdirSync(base)) {
    // Las miniaturas son del panel; las páginas a medida van solo si su demo se sube.
    if (name === "templates") continue;
    if (name === "custom") {
      for (const key of existsSync(join(base, "custom")) ? readdirSync(join(base, "custom")) : []) if (custom.has(key)) dirs.push(join("custom", key));
    } else dirs.push(name);
  }
  return dirs;
}

function run(cmd, args, { cwd, env, timeoutS }) {
  return new Promise((done) => {
    const child = spawn(cmd, args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    const keep = (chunk) => {
      out = (out + chunk).slice(-20_000);
      process.stderr.write(chunk);
    };
    child.stdout.on("data", keep);
    child.stderr.on("data", keep);
    const timer = setTimeout(() => child.kill("SIGTERM"), timeoutS * 1000);
    child.on("close", (code, signal) => {
      clearTimeout(timer);
      done({ code: signal ? null : code, signal, out });
    });
  });
}

/** Solo lo que necesita el build: la clave secreta y el token de Cloudflare no llegan a Next. */
export function buildEnv(env, base) {
  const keep = ["PATH", "HOME", "TMPDIR", "LANG", "NODE_OPTIONS"];
  const out = Object.fromEntries(keep.filter((k) => process.env[k] !== undefined).map((k) => [k, process.env[k]]));
  return {
    ...out,
    NODE_ENV: "production",
    NEXT_TELEMETRY_DISABLED: "1",
    NEXT_PUBLIC_SUPABASE_URL: env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    DEMOS_SITE_URL: base,
  };
}

async function deploy(env) {
  const args = ["pages", "deploy", OUT, "--project-name", env.CF_PAGES_PROJECT, "--branch", "main", "--commit-dirty=true"];
  const denv = { ...process.env, CLOUDFLARE_API_TOKEN: env.CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID: env.CLOUDFLARE_ACCOUNT_ID, WRANGLER_SEND_METRICS: "false" };
  for (let attempt = 1; attempt <= DEPLOY_RETRIES + 1; attempt++) {
    // Desde sitio-demos/ para que wrangler no levante el .env.local del panel.
    const r = await run(join(BIN, "wrangler"), args, { cwd: SITE, env: denv, timeoutS: DEPLOY_TIMEOUT_S });
    if (r.code === 0) return { url: /https:\/\/[^\s]+\.pages\.dev[^\s]*/.exec(r.out)?.[0] ?? null };
    log("deploy_failed", { attempt, code: r.code, signal: r.signal });
    if (attempt <= DEPLOY_RETRIES) await new Promise((ok) => setTimeout(ok, attempt * 5000));
  }
  throw new Error("No se pudo subir a Cloudflare Pages (ver el error de wrangler arriba). La base no se tocó.");
}

async function main() {
  const started = Date.now();
  const { flags } = parseArgs(process.argv.slice(2));
  if (flags.help || flags.h) {
    console.log("Uso: npm run demos:subir [-- --dry-run | --local] [--json] (ver el encabezado del archivo)");
    return;
  }
  const local = !!flags.local;
  const dryRun = !!flags["dry-run"];
  const env = readEnvFile(join(ROOT, local ? ".env.local" : ".env.demos"), Object.fromEntries(Object.entries(process.env)));
  const checked = checkEnv(env, { local });
  if (checked.error) throw new Error(checked.error);
  const { base } = checked;

  const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db
    .from("demos")
    .select("id,status,public_slug,live_slug,expires_at,template,content,design_spec,custom_page")
    .or("status.eq.published,live_slug.not.is.null");
  if (error) throw new Error(`No se pudieron leer las demos: ${error.message}`);
  const now = Date.now();
  const p = planDeploy(data ?? [], now, (d) => canRender(d));
  for (const d of p.broken) log("skipped_unrenderable", { demo: d.id, custom_page: d.custom_page, template: d.template });

  const rows = p.include.map(toSiteRow);
  mkdirSync(join(SITE, ".data"), { recursive: true });
  writeFileSync(join(SITE, ".data", "demos.json"), JSON.stringify(rows));
  rmSync(OUT, { recursive: true, force: true });
  log("build_started", { demos: rows.length });
  const b = await run(join(BIN, "next"), ["build"], { cwd: SITE, env: buildEnv(env, base), timeoutS: BUILD_TIMEOUT_S });
  if (b.code !== 0) throw new Error("Falló el armado del sitio (ver el error de Next arriba). No se subió nada.");
  rmSync(join(OUT, EMPTY_SLUG), { recursive: true, force: true });

  const pub = join(ROOT, "public");
  for (const dir of assetDirs(pub, rows)) cpSync(join(pub, "demo-assets", dir), join(OUT, "demo-assets", dir), { recursive: true });
  const missing = rows.filter((r) => !existsSync(join(OUT, r.slug, "index.html")));
  if (missing.length) throw new Error(`El sitio armado no tiene ${missing.length} de las páginas. No se subió nada.`);
  log("build_done", { demos: rows.length, seconds: Math.round((Date.now() - started) / 1000) });

  let url = null;
  if (!dryRun) {
    if (!local) url = (await deploy(env)).url;
    // Lo subido manda: se marca lo que quedó online y se limpia lo que se bajó.
    let failed = 0;
    for (const d of p.include) {
      const r = await db.from("demos").update({ live_slug: d.public_slug }).eq("id", d.id);
      if (r.error) failed++;
    }
    for (const d of p.takeDown) {
      const r = await db.from("demos").update({ live_slug: null }).eq("id", d.id);
      if (r.error) failed++;
    }
    await db.from("audit_events").insert({
      actor_id: null,
      action: "site.deployed",
      entity_type: "site",
      entity_id: local ? "local" : env.CF_PAGES_PROJECT,
      metadata: { included: p.include.length, taken_down: p.takeDown.length, skipped: p.broken.length, deployment: url ?? (local ? LOCAL_SITE_URL : null) },
    });
    if (failed) {
      log("db_update_failed", { failed });
      process.exitCode = 1;
    }
  }

  const summary = {
    mode: dryRun ? "dry-run" : local ? "local" : "cloudflare",
    seconds: Math.round((Date.now() - started) / 100) / 10,
    online: p.include.length,
    taken_down: dryRun ? 0 : p.takeDown.length,
    to_take_down: dryRun ? p.takeDown.length : 0,
    skipped: p.broken.map((d) => ({ id: d.id, custom_page: d.custom_page, template: d.template })),
    site: base,
    deployment: url,
  };
  log("done", { seconds: summary.seconds, online: summary.online });
  if (flags.json) console.log(JSON.stringify(summary, null, 2));
  else {
    const where = dryRun ? "armado en sitio-demos/out (sin subir)" : local ? `armado en sitio-demos/out; miralo con npm run demos:ver (${LOCAL_SITE_URL})` : `subido a ${base}`;
    console.log(`Sitio de demos ${where} en ${summary.seconds}s.`);
    console.log(`Online: ${summary.online}. Bajadas: ${dryRun ? `${p.takeDown.length} (se bajarían)` : p.takeDown.length}.`);
    if (p.broken.length) console.log(`Sin subir porque no se pueden mostrar: ${p.broken.map((d) => d.id).join(", ")}. Revisá su página en el código.`);
    if (url) console.log(`Esta subida: ${url}`);
  }
  if (p.broken.length) process.exitCode = 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().catch((e) => {
    console.error(`Error: ${e.message}`);
    process.exit(1);
  });
}
