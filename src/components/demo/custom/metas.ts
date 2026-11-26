/**
 * Páginas a medida registradas (solo datos, sin componentes): firmas, a quién pertenece cada una
 * y si ya se vendió. Agregar una página = su carpeta `<clave>/` con `meta.ts` y `landing.tsx`,
 * una línea acá y otra en `registry.tsx`. El test de firmas frena las que se parecen.
 */
import type { CustomPageMeta } from "@/lib/demos/signature";

export const CUSTOM_PAGE_METAS: CustomPageMeta[] = [];

export function customPageMeta(key: string | null | undefined): CustomPageMeta | null {
  return CUSTOM_PAGE_METAS.find((m) => m.key === key) ?? null;
}
