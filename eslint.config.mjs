import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Lo que arma el sitio estático de las demos.
    "sitio-demos/.next/**",
    "sitio-demos/out/**",
    "sitio-demos/.wrangler/**",
    ".wrangler/**",
    "sitio-demos/next-env.d.ts",
    // Skills de agentes: scripts y assets de terceros, no son código de la app.
    ".claude/**",
    // Maquetas del rediseño del panel, fuera de git.
    ".impeccable/**",
  ]),
]);

export default eslintConfig;
