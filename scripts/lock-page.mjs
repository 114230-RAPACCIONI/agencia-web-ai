#!/usr/bin/env node
// Congela una página a medida: guarda el hash de su código y sus imágenes en locks.json.
// Desde ahí el test falla si alguien la edita; un cambio va en una clave nueva (<nombre>-v2) con aprobación nueva.
// Uso: node scripts/lock-page.mjs <clave>
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pageHash } from "./page-hash.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const key = process.argv[2];
if (!key || !/^[a-z0-9]+(-[a-z0-9]+)*-v[0-9]+$/.test(key)) {
  console.error('Uso: node scripts/lock-page.mjs <clave>  (ej. "cafe-lumbre-v1")');
  process.exit(1);
}
const file = path.join(root, "src/components/demo/custom/locks.json");
const locks = JSON.parse(readFileSync(file, "utf8"));
locks[key] = pageHash(root, key);
const sorted = Object.fromEntries(Object.entries(locks).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(file, `${JSON.stringify(sorted, null, 2)}\n`);
console.log(`${key} congelada: ${locks[key]}`);
