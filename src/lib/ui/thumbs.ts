import { customPageMeta } from "@/components/demo/custom/metas";

/** Medida de la captura: la vidriera del panel es 16:10. */
export const THUMB = { width: 640, height: 400 } as const;

/**
 * Captura guardada de una página a medida (`public/demo-assets/custom/<clave>/thumb.jpg`).
 * El test de miniaturas exige el archivo para cada página registrada; sin página registrada no hay captura
 * y la vidriera muestra el vidrio vacío.
 */
export function demoThumb(customPage: string | null | undefined): string | null {
  const meta = customPageMeta(customPage);
  return meta ? `/demo-assets/custom/${meta.key}/thumb.jpg` : null;
}
