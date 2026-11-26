import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

/** Carpetas de trabajo de impeccable en la raíz de cada página: maquetas, capturas y placas fuente, sin versionar. */
const WORK_DIRS = new Set([".impeccable", "assets"]);

function files(dir, isPageRoot = false) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => !(isPageRoot && WORK_DIRS.has(name)))
    .flatMap((name) => {
      const full = path.join(dir, name);
      return statSync(full).isDirectory() ? files(full) : [full];
    })
    .sort();
}

/**
 * Hash del código (src/components/demo/custom/<clave>/) y las imágenes (public/demo-assets/custom/<clave>/) de una página.
 * `.impeccable/` y `assets/` quedan afuera: son el trabajo de diseño que no se versiona.
 */
export function pageHash(root, key) {
  const h = createHash("sha256");
  for (const [dir, isPageRoot] of [
    [`src/components/demo/custom/${key}`, true],
    [`public/demo-assets/custom/${key}`, false],
  ]) {
    for (const f of files(path.join(root, dir), isPageRoot)) {
      h.update(path.relative(root, f).split(path.sep).join("/"));
      h.update("\0");
      h.update(readFileSync(f));
      h.update("\0");
    }
  }
  return h.digest("hex");
}
