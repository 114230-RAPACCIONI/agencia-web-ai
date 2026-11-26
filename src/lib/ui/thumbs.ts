import { customPageMeta } from "@/components/demo/custom/metas";
import { templateById } from "@/lib/demos/templates";

/** Medida de la captura: la vidriera del panel es 16:10. */
export const THUMB = { width: 640, height: 400 } as const;

/**
 * Captura guardada de la página de una demo: la página a medida (`public/demo-assets/custom/<clave>/thumb.jpg`)
 * o, si no tiene, su plantilla con el contenido de partida (`public/demo-assets/templates/<id>/thumb.jpg`).
 * El test de miniaturas exige el archivo para cada página y cada plantilla; sin ninguna de las dos no hay
 * captura y la vidriera muestra el vidrio vacío.
 */
export function demoThumb(customPage: string | null | undefined, template?: string | null): string | null {
  const meta = customPageMeta(customPage);
  if (meta) return `/demo-assets/custom/${meta.key}/thumb.jpg`;
  if (customPage) return null;
  const t = templateById(template ?? null);
  return t ? `/demo-assets/templates/${t.id}/thumb.jpg` : null;
}
