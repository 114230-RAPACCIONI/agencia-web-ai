import type { ComponentType } from "react";
import type { DemoContent } from "@/lib/demos/content";

/** Componente de cada página a medida, por clave. Misma lista que `metas.ts` (lo verifica el test). */
export const CUSTOM_PAGE_COMPONENTS: Record<string, ComponentType<{ content: DemoContent }>> = {};
