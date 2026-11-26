// Permite que un script de Node (22.18+, con type stripping) importe módulos TS de src/ tal como los
// resuelve Next: alias «@/» y rutas relativas sin extensión. Solo para scripts locales, no para la app.
//
//   node --import ./scripts/ts-hooks.mjs scripts/<script>.mjs
import { existsSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

if (typeof registerHooks !== "function" || !process.features?.typescript) {
  throw new Error("Hace falta Node 22.18+ (registerHooks y type stripping).");
}

const SRC = fileURLToPath(new URL("../src/", import.meta.url));
const EXTS = [".ts", ".tsx", "/index.ts"];

function withExtension(path) {
  if (existsSync(path) && statSync(path).isFile()) return path;
  for (const ext of EXTS) if (existsSync(path + ext)) return path + ext;
  return null;
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    let target = null;
    if (specifier.startsWith("@/")) target = withExtension(SRC + specifier.slice(2));
    else if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
      target = withExtension(fileURLToPath(new URL(specifier, context.parentURL)));
    }
    return target ? nextResolve(pathToFileURL(target).href, context) : nextResolve(specifier, context);
  },
  // package.json no declara "type": sin esto Node prueba CommonJS primero y avisa en cada archivo.
  load(url, context, nextLoad) {
    if (url.startsWith("file:") && url.endsWith(".ts")) return nextLoad(url, { ...context, format: "module-typescript" });
    return nextLoad(url, context);
  },
});
