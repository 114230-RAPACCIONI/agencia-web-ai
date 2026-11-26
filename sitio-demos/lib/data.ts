import { readFileSync } from "node:fs";
import path from "node:path";
import type { PublishedDemo } from "@/lib/demos/public";
import { EMPTY_SLUG } from "@/lib/demos/site";

/** Una demo del sitio: lo que escribe `npm run demos:subir` en .data/demos.json antes de armar el sitio. */
export type SiteDemoRow = PublishedDemo & { slug: string };

let cache: SiteDemoRow[] | null = null;

export function siteDemos(): SiteDemoRow[] {
  cache ??= JSON.parse(readFileSync(path.join(process.cwd(), ".data/demos.json"), "utf8")) as SiteDemoRow[];
  return cache;
}

export function siteParams(): { slug: string }[] {
  const rows = siteDemos();
  return rows.length ? rows.map((d) => ({ slug: d.slug })) : [{ slug: EMPTY_SLUG }];
}

export function siteDemo(slug: string): SiteDemoRow | null {
  return siteDemos().find((d) => d.slug === slug) ?? null;
}
