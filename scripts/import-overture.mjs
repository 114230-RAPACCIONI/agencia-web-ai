#!/usr/bin/env node
// Importa negocios de Overture Maps (places) como leads en el Supabase LOCAL. Uso de línea de comandos,
// no es código de la app: la app nunca importa DuckDB. Node 22.18+ (type stripping) y @duckdb/node-api (dev).
//
//   npm run import:overture -- --province AR-X --city "Villa General Belgrano" --rubros cafeteria,restaurante,alojamiento [--dry-run]
//   npm run import:overture -- --province AR-X --bbox -64.75,-32.30,-64.35,-31.80 --rubros all --dry-run
//
// Flags:
//   --province AR-X       Provincia (ISO 3166-2, ver PROVINCES en src/lib/leads/osm.ts). Obligatoria.
//   --city "<nombre>"     Localidad, municipio o departamento según Overture divisions (opcional).
//   --bbox x0,y0,x1,y1    Caja lon/lat explícita (reemplaza a --city).
//   --margin-km N         Agranda la caja de la ciudad N km por lado (filtra por caja, no por polígono).
//   --rubros a,b|all      Ids de OSM_CATEGORIES. Obligatorio.
//   --min-confidence 0.5  Confianza mínima de Overture (0-1).
//   --limit 300           Máximo de leads nuevos por corrida.
//   --release <r>         Release de Overture (por defecto OVERTURE_RELEASE).
//   --dry-run             No escribe: muestra conteos y ejemplos.
//   --remote              Permite una URL de Supabase que no es local. Sin esto, se niega.
//   --json                Resumen en JSON.
//
// Atribución: Overture Maps Foundation, places bajo CDLA Permissive 2.0 (y Apache 2.0 / CC0 según la
// fuente de cada aporte). Cada lead guarda sus fuentes y licencias en leads.source_record.
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LeadIndex } from "../src/lib/leads/dedupe";
import { PROVINCES } from "../src/lib/leads/osm";
import {
  OVERTURE_DIVISION_AREAS,
  OVERTURE_PLACES,
  OVERTURE_RELEASE,
  expandBbox,
  licensesOf,
  parseBbox,
  parseRubros,
  placeToCandidate,
  taxonomySqlFilter,
} from "../src/lib/leads/overture";
import { computeScore } from "../src/lib/leads/score";
import { parseArgs } from "./stock.mjs";

const UNIQUE_VIOLATION = "23505";
const RELEASE_RE = /^\d{4}-\d{2}-\d{2}\.\d+$/;
const DEFAULT_TIMEOUT_S = 900;
const log = (event, data = {}) => console.error(JSON.stringify({ at: new Date().toISOString(), event, ...data }));

/** Completa el entorno con .env.local sin pisar lo que ya está definido. Nunca imprime valores. */
export function loadEnv(env = process.env, cwd = process.cwd()) {
  const f = join(cwd, ".env.local");
  if (!existsSync(f)) return env;
  for (const line of readFileSync(f, "utf8").split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m && env[m[1]] === undefined) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
  return env;
}

/** Solo loopback cuenta como local. */
export function isLocalSupabaseUrl(raw) {
  try {
    const h = new URL(raw).hostname.replace(/^\[|\]$/g, "");
    return h === "localhost" || h === "::1" || /^127\.\d+\.\d+\.\d+$/.test(h);
  } catch {
    return false;
  }
}

/** Valida y normaliza los flags. Devuelve { error } con un mensaje para el usuario si algo falta. */
export function parseOptions(flags) {
  const province = PROVINCES.find((p) => p.code === String(flags.province ?? "").toUpperCase());
  if (!province) return { error: "Falta --province con un código válido (ej. AR-X para Córdoba)." };
  const rubros = parseRubros(typeof flags.rubros === "string" ? flags.rubros : null);
  if (!rubros) return { error: "Falta --rubros con ids válidos (ej. cafeteria,restaurante,alojamiento) o «all»." };
  const bbox = flags.bbox === undefined ? null : parseBbox(String(flags.bbox));
  if (flags.bbox !== undefined && !bbox) return { error: "--bbox debe ser minLon,minLat,maxLon,maxLat." };
  const city = typeof flags.city === "string" ? flags.city.replace(/\s+/g, " ").trim().slice(0, 80) : null;
  if (flags.city !== undefined && !city) return { error: "--city vacío." };
  const num = (v, def, min, max) => {
    const n = v === undefined ? def : Number(v);
    return Number.isFinite(n) && n >= min && n <= max ? n : null;
  };
  const minConfidence = num(flags["min-confidence"], 0.5, 0, 1);
  const limit = num(flags.limit, 300, 1, 5000);
  const marginKm = num(flags["margin-km"], 0, 0, 50);
  if (minConfidence === null || limit === null || marginKm === null) return { error: "--min-confidence (0-1), --limit (1-5000) o --margin-km (0-50) inválidos." };
  const release = String(flags.release ?? OVERTURE_RELEASE);
  if (!RELEASE_RE.test(release)) return { error: "--release con formato AAAA-MM-DD.N." };
  return {
    province,
    rubros,
    bbox,
    city,
    minConfidence,
    limit: Math.floor(limit),
    marginKm,
    release,
    dryRun: !!flags["dry-run"],
    remote: !!flags.remote,
    json: !!flags.json,
  };
}

const sqlNum = (n) => {
  if (!Number.isFinite(n)) throw new Error("número inválido en la consulta");
  return String(n);
};

async function rows(conn, sql, params) {
  const r = await conn.runAndReadAll(sql, params);
  return r.getRowObjectsJson();
}

/** Caja (y polígono si viene de divisions) del área pedida. */
async function resolveArea(conn, o) {
  if (o.bbox) return { bbox: o.bbox, polygon: false, label: `bbox ${Object.values(o.bbox).join(",")}`, city: o.city };
  const src = OVERTURE_DIVISION_AREAS(o.release);
  const base = `FROM read_parquet('${src}') WHERE country = 'AR' AND region = $1 AND is_land`;
  let found;
  if (o.city) {
    found = await rows(
      conn,
      `SELECT id, names.primary AS name, subtype, bbox ${base}
         AND subtype IN ('locality', 'localadmin', 'county')
         AND (strip_accents(lower(names.primary)) = strip_accents(lower($2))
              OR strip_accents(lower(names.primary)) = 'departamento ' || strip_accents(lower($2)))`,
      [o.province.code, o.city],
    );
    const rank = { locality: 0, localadmin: 1, county: 2 };
    found.sort((a, b) => rank[a.subtype] - rank[b.subtype]);
    const best = found.filter((f) => f.subtype === found[0]?.subtype);
    if (!best.length) throw new Error(`No encontré «${o.city}» en ${o.province.name} (Overture divisions). Probá con --bbox.`);
    if (best.length > 1) throw new Error(`«${o.city}» es ambiguo en ${o.province.name} (${best.length} áreas). Usá --bbox.`);
    found = best;
  } else {
    found = await rows(conn, `SELECT id, names.primary AS name, subtype, bbox ${base} AND subtype = 'region'`, [o.province.code]);
    if (!found.length) throw new Error(`No encontré la provincia ${o.province.code} en Overture divisions.`);
  }
  const bb = found.reduce(
    (a, f) => ({
      xmin: Math.min(a.xmin, f.bbox.xmin),
      ymin: Math.min(a.ymin, f.bbox.ymin),
      xmax: Math.max(a.xmax, f.bbox.xmax),
      ymax: Math.max(a.ymax, f.bbox.ymax),
    }),
    { xmin: 180, ymin: 90, xmax: -180, ymax: -90 },
  );
  const usePolygon = !(o.marginKm > 0);
  if (usePolygon) {
    await conn.run(
      `CREATE OR REPLACE TEMP TABLE area AS SELECT ST_Union_Agg(geometry) AS geom FROM read_parquet('${src}') WHERE id IN (${found.map((_, i) => `$${i + 1}`).join(", ")})`,
      found.map((f) => f.id),
    );
  }
  return {
    bbox: expandBbox(bb, o.marginKm),
    polygon: usePolygon,
    label: `${found[0].name} (${found[0].subtype})${o.marginKm ? ` + ${o.marginKm} km` : ""}`,
    city: o.city ? found[0].name : null,
  };
}

async function fetchPlaces(conn, o, area) {
  const filter = taxonomySqlFilter(o.rubros);
  if (!filter) throw new Error("Rubros sin mapeo a Overture.");
  const b = area.bbox;
  return rows(
    conn,
    `SELECT id, names.primary AS name, taxonomy, basic_category, confidence, operating_status,
            websites, socials, phones, emails, addresses,
            list_transform(sources, lambda s: {'dataset': s.dataset, 'license': s.license, 'record_id': s.record_id, 'update_time': s.update_time}) AS sources,
            (bbox.xmin + bbox.xmax) / 2 AS lon, (bbox.ymin + bbox.ymax) / 2 AS lat
       FROM read_parquet('${OVERTURE_PLACES(o.release)}') p
      WHERE bbox.xmin <= ${sqlNum(b.xmax)} AND bbox.xmax >= ${sqlNum(b.xmin)}
        AND bbox.ymin <= ${sqlNum(b.ymax)} AND bbox.ymax >= ${sqlNum(b.ymin)}
        AND names.primary IS NOT NULL
        AND ${filter}
        ${area.polygon ? "AND ST_Intersects(p.geometry, (SELECT geom FROM area))" : ""}`,
  );
}

/**
 * Filtra por estado y confianza. En la release 2026-11-18.0 casi todos los registros vienen con
 * operating_status vacío: vacío cuenta como abierto; se descarta solo lo marcado como cerrado.
 */
export function selectOpen(places, minConfidence) {
  const stats = { closed: 0, low_confidence: 0, status_open: 0, status_null: 0 };
  const kept = [];
  for (const p of places) {
    if (p.operating_status && p.operating_status !== "open") {
      stats.closed++;
      continue;
    }
    if (typeof p.confidence !== "number" || p.confidence < minConfidence) {
      stats.low_confidence++;
      continue;
    }
    if (p.operating_status === "open") stats.status_open++;
    else stats.status_null++;
    kept.push(p);
  }
  return { kept, stats };
}

/** Decide qué hacer con cada candidato: ya importado, vincular a un lead existente o insertar. */
export function plan(cands, index, limit) {
  const sorted = [...cands].sort((a, b) => b.score - a.score || a.business_name.localeCompare(b.business_name));
  const out = { insert: [], link: [], already: [], over_limit: 0 };
  for (const c of sorted) {
    const dup = index.find(c);
    if (dup?.reason === "overture_id") out.already.push(c);
    else if (dup) out.link.push({ cand: c, id: dup.id, reason: dup.reason });
    else if (out.insert.length >= limit) out.over_limit++;
    else {
      out.insert.push(c);
      // Dos registros de Overture del mismo local en la misma corrida: el segundo se vincula.
      index.add({ id: `nuevo:${c.overture_id}`, ...c });
    }
  }
  return out;
}

/** Fila para leads: solo columnas de la tabla (web_presence y rubro son de la corrida). */
export function toInsertRow(c) {
  return {
    business_name: c.business_name,
    category: c.category,
    city: c.city,
    region: c.region,
    address: c.address,
    phone: c.phone,
    email: c.email,
    website_url: c.website_url,
    domain: c.domain,
    has_website: c.has_website,
    score: c.score,
    source: "overture",
    country_code: "AR",
    overture_id: c.overture_id,
    lat: c.lat,
    lon: c.lon,
    source_record: c.source_record,
  };
}

async function loadExisting(db) {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from("leads")
      .select("id,business_name,city,phone,domain,lat,lon,overture_id")
      .eq("country_code", "AR")
      .order("created_at", { ascending: true })
      .range(from, from + 999);
    if (error) throw new Error(`No se pudieron leer los leads: ${error.message}`);
    all.push(...(data ?? []));
    if (!data || data.length < 1000) return all;
  }
}

function sample(c) {
  return {
    business_name: c.business_name,
    category: c.category,
    city: c.city,
    address: c.address,
    phone: c.phone,
    website_url: c.website_url,
    web_presence: c.web_presence,
    score: c.score,
    overture_id: c.overture_id,
    sources: c.source_record.sources.map((s) => `${s.dataset} (${s.license})`).join(", "),
  };
}

async function main() {
  const started = Date.now();
  const { flags } = parseArgs(process.argv.slice(2));
  if (flags.help || flags.h) {
    console.log("Uso: npm run import:overture -- --province AR-X [--city <nombre> | --bbox x0,y0,x1,y1] --rubros a,b [--dry-run] (ver el encabezado del archivo)");
    return;
  }
  const o = parseOptions(flags);
  if (o.error) throw new Error(o.error);

  loadEnv();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !process.env.SUPABASE_SECRET_KEY) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SECRET_KEY (entorno o .env.local).");
  if (!isLocalSupabaseUrl(url) && !o.remote) {
    throw new Error(`La URL de Supabase no es local (${new URL(url).host}). Para escribir ahí, pasá --remote a propósito.`);
  }
  const deadline = setTimeout(() => {
    log("timeout", { seconds: DEFAULT_TIMEOUT_S });
    process.exit(2);
  }, DEFAULT_TIMEOUT_S * 1000);
  deadline.unref();

  const { DuckDBInstance } = await import("@duckdb/node-api");
  const duck = await DuckDBInstance.create(":memory:");
  const conn = await duck.connect();
  await conn.run("INSTALL httpfs; LOAD httpfs; INSTALL spatial; LOAD spatial; SET s3_region = 'us-west-2'; SET http_retries = 3; SET http_timeout = 60;");

  const area = await resolveArea(conn, o);
  log("area_resolved", { area: area.label, bbox: area.bbox, polygon: area.polygon });
  const places = await fetchPlaces(conn, o, area);
  log("places_fetched", { rows: places.length, ms: Date.now() - started });

  const { kept, stats } = selectOpen(places, o.minConfidence);
  const ctx = { rubros: o.rubros, region: o.province.name, city: area.city, release: o.release };
  let invalid = 0;
  const cands = [];
  for (const p of kept) {
    const c = placeToCandidate(p, ctx);
    if (!c) {
      invalid++;
      continue;
    }
    cands.push({ ...c, score: computeScore(c) });
  }

  const { createAdminClient } = await import("../src/lib/supabase/admin");
  const db = createAdminClient();
  const index = new LeadIndex(await loadExisting(db));
  const p = plan(cands, index, o.limit);

  let inserted = 0;
  let linked = 0;
  let failed = 0;
  let dbDuplicates = 0;
  const insertedRows = [];
  if (!o.dryRun) {
    for (const c of p.insert) {
      const { error } = await db.from("leads").insert(toInsertRow(c));
      if (!error) {
        inserted++;
        insertedRows.push(c);
      } else if (error.code === UNIQUE_VIOLATION) dbDuplicates++;
      else {
        failed++;
        log("insert_failed", { overture_id: c.overture_id, code: error.code, message: error.message.slice(0, 200) });
      }
    }
    for (const { cand, id } of p.link) {
      if (id.startsWith("nuevo:")) continue;
      // Solo se completa lo que falta: nunca se pisan datos del lead existente.
      const a = await db.from("leads").update({ overture_id: cand.overture_id }).eq("id", id).is("overture_id", null).select("id");
      if (cand.lat != null) await db.from("leads").update({ lat: cand.lat, lon: cand.lon }).eq("id", id).is("lat", null);
      if (!a.error && a.data?.length) linked++;
    }
  }

  const web = { none: 0, social_only: 0, own: 0 };
  for (const c of cands) web[c.web_presence]++;
  const summary = {
    dry_run: o.dryRun,
    release: o.release,
    area: area.label,
    rubros: o.rubros,
    seconds: Math.round((Date.now() - started) / 100) / 10,
    found: places.length,
    excluded: { closed: stats.closed, low_confidence: stats.low_confidence, invalid },
    operating_status: { open: stats.status_open, sin_dato: stats.status_null },
    candidates: cands.length,
    web,
    plan: {
      new: p.insert.length,
      already_imported: p.already.length,
      duplicates_of_existing: p.link.filter((l) => !l.id.startsWith("nuevo:")).length,
      duplicates_in_run: p.link.filter((l) => l.id.startsWith("nuevo:")).length,
      over_limit: p.over_limit,
      by_reason: p.link.reduce((acc, l) => ({ ...acc, [l.reason]: (acc[l.reason] ?? 0) + 1 }), {}),
    },
    written: o.dryRun ? null : { inserted, linked, db_duplicates: dbDuplicates, failed },
    licenses: licensesOf(cands),
    samples: (o.dryRun ? p.insert : insertedRows).slice(0, 3).map(sample),
  };
  log("done", { seconds: summary.seconds, found: summary.found, inserted, failed });
  if (o.json) console.log(JSON.stringify(summary, null, 2));
  else {
    console.log(`${o.dryRun ? "[dry-run] " : ""}${summary.area} · ${o.rubros.join(", ")} · release ${o.release} · ${summary.seconds}s`);
    console.log(`Encontrados ${summary.found}; descartados: ${stats.closed} cerrados, ${stats.low_confidence} con confianza < ${o.minConfidence}, ${invalid} inválidos.`);
    console.log(`Candidatos ${cands.length}: sin web ${web.none}, solo redes ${web.social_only}, web propia ${web.own}.`);
    console.log(`Nuevos ${p.insert.length}, ya importados ${p.already.length}, duplicados de leads existentes ${summary.plan.duplicates_of_existing}, duplicados en la corrida ${summary.plan.duplicates_in_run}, fuera del tope ${p.over_limit}.`);
    if (summary.written) console.log(`Escritos: ${inserted} insertados, ${linked} vinculados, ${dbDuplicates} rechazados por duplicado, ${failed} con error.`);
    console.log(`Fuentes: ${summary.licenses.join("; ") || "—"}. © Overture Maps Foundation.`);
    for (const s of summary.samples) console.log(`  - ${JSON.stringify(s)}`);
  }
  conn.closeSync?.();
  if (failed) process.exitCode = 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().catch((e) => {
    console.error(`Error: ${e.message}`);
    process.exit(1);
  });
}
