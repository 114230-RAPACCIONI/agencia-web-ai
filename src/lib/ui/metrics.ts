import { templateById } from "@/lib/demos/templates";
import {
  FUNNEL_STAGES,
  MIN_SAMPLE,
  formatRate,
  type Dimension,
  type FunnelRow,
  type FunnelSummary,
  type StageKey,
} from "@/lib/metrics/funnel";

export const ALL_KEY = "todos";

/** Cada prospecto cae en un solo grupo de `funnel_by`, así que la suma de los grupos es el total. */
export function totalRow(rows: readonly FunnelRow[]): FunnelRow {
  const total = { key: ALL_KEY, label: "Todos los prospectos" } as FunnelRow;
  for (const s of FUNNEL_STAGES) total[s.key] = rows.reduce((n, r) => n + (r[s.key] ?? 0), 0);
  return total;
}

const VARIANT_LABEL: Record<string, string> = {
  directo: "Directo",
  pregunta: "Con una pregunta",
  observacion: "Con una observación",
};

/** Nombre legible del grupo: rubros con mayúscula, plantillas por su nombre y versiones en castellano. */
export function groupLabel(dimension: Dimension, key: string, label: string): string {
  if (dimension === "template") return templateById(key)?.label ?? label;
  if (dimension === "variant") return VARIANT_LABEL[key] ?? label;
  if (dimension === "category") return label.charAt(0).toLocaleUpperCase("es-AR") + label.slice(1);
  return label;
}

/** La frase que explica el embudo elegido: dónde se cae más, o por qué no se marca. */
export function dropLine(s: FunnelSummary): { lead: string; detail: string } {
  const found = s.stages[0]?.count ?? 0;
  if (found === 0) return { lead: "Todavía no hay prospectos en este grupo.", detail: "" };
  const i = s.worst ? s.stages.findIndex((x) => x.key === s.worst) : -1;
  if (i > 0) {
    const prev = s.stages[i - 1];
    const cur = s.stages[i];
    return {
      lead: `La mayor caída está en «${cur.label}».`,
      detail: `De ${prev.count.toLocaleString("es-AR")} en «${prev.label}», ${cur.count.toLocaleString("es-AR")} llegaron a «${cur.label}» (${formatRate(cur.rate)}). Se quedaron ${(prev.count - cur.count).toLocaleString("es-AR")} en el camino.`,
    };
  }
  if (s.smallSample)
    return {
      lead: "Muestra chica.",
      detail: `Con menos de ${MIN_SAMPLE} prospectos el porcentaje no dice mucho, así que no se marca la mayor caída.`,
    };
  return {
    lead: "No hay una caída para marcar.",
    detail: `Se marca solo cuando la etapa anterior tiene ${MIN_SAMPLE} prospectos o más.`,
  };
}

/**
 * Lo que se lee al lado de cada etapa: el porcentaje sobre la anterior o, si llegaron más que a la anterior
 * (las etapas no siempre van en orden), cuántos más. Un embudo que "crece" se leía como un error.
 */
export function rateLabel(stages: readonly { count: number; rate: number | null }[], i: number): string {
  const s = stages[i];
  const prev = stages[i - 1];
  if (s && prev && s.rate !== null && s.rate > 1) return `+${(s.count - prev.count).toLocaleString("es-AR")} fuera de orden`;
  return formatRate(s?.rate ?? null);
}

/** Adónde ir a destrabar la etapa donde más se pierde. */
const STAGE_ACTION: Partial<Record<StageKey, { href: string; label: string }>> = {
  contactable: { href: "/leads?status=new", label: "Revisar los prospectos nuevos" },
  approved: { href: "/aprobaciones", label: "Ir a Aprobaciones" },
  sent: { href: "/aprobaciones", label: "Mandar lo aprobado" },
  demo_opened: { href: "/leads?status=contacted", label: "Ver los contactados" },
  replied: { href: "/leads?status=contacted", label: "Ver los contactados" },
  meeting: { href: "/leads?status=replied", label: "Ver los que respondieron" },
  won: { href: "/leads?status=negotiating", label: "Ver los que están negociando" },
};

export function stageAction(worst: StageKey | null): { href: string; label: string } | null {
  return worst ? (STAGE_ACTION[worst] ?? null) : null;
}
