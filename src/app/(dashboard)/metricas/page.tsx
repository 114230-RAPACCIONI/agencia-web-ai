import Link from "next/link";
import { DataTable, type Column } from "@/components/dashboard/data-table";
import { EmptyState } from "@/components/dashboard/empty-state";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { FunnelChart } from "@/components/dashboard/funnel-chart";
import { PageHeader } from "@/components/dashboard/page-header";
import { Tabs } from "@/components/dashboard/tabs";
import { buttonVariants } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import {
  DIMENSIONS,
  FUNNEL_STAGES,
  MIN_SAMPLE,
  formatRate,
  parseDimension,
  parseFunnelRows,
  sinceFor,
  summarize,
  type Dimension,
  type FunnelSummary,
} from "@/lib/metrics/funnel";
import { ALL_KEY, dropLine, groupLabel, rateLabel, stageAction, totalRow } from "@/lib/ui/metrics";
import { cn } from "@/lib/utils";

const WINDOWS = [
  { value: "all", label: "Todo", days: null },
  { value: "30", label: "30 días", days: 30 },
  { value: "7", label: "7 días", days: 7 },
] as const;

const PLURAL: Record<Dimension, string> = {
  campaign: "campaña",
  category: "rubro",
  template: "plantilla",
  variant: "versión de mensaje",
};

function href(por: string, ventana: string, grupo?: string) {
  const q = new URLSearchParams({ por, ventana });
  if (grupo && grupo !== ALL_KEY) q.set("grupo", grupo);
  return `/metricas?${q}`;
}

export default async function MetricsPage({ searchParams }: { searchParams: Promise<{ por?: string; ventana?: string; grupo?: string }> }) {
  const sp = await searchParams;
  const dimension = parseDimension(sp.por);
  const win = WINDOWS.find((w) => w.value === sp.ventana) ?? WINDOWS[0];

  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.rpc("funnel_by", { p_dimension: dimension, p_since: sinceFor(win.days) });
  const raw = parseFunnelRows(data);
  const groups = raw.map((r) => summarize({ ...r, label: groupLabel(dimension, r.key, r.label) }));
  const total = summarize(totalRow(raw));
  const current = groups.find((g) => g.key === sp.grupo) ?? total;
  const drop = dropLine(current);
  const action = stageAction(current.worst);

  const columns: Column<FunnelSummary>[] = [
    {
      key: "grupo",
      header: DIMENSIONS[dimension],
      className: "min-w-[180px]",
      cell: (g) => (
        <span className="grid">
          <span className={cn("font-semibold", g.key === ALL_KEY && "font-bold")}>{g.label}</span>
          {g.smallSample && g.key !== ALL_KEY && <small className="text-xs text-ink-2">Muestra chica</small>}
        </span>
      ),
    },
    ...FUNNEL_STAGES.map(
      (st, i): Column<FunnelSummary> => ({
        key: st.key,
        header: st.label,
        align: "right",
        className: "tabular-nums",
        cell: (g) => {
          const s = g.stages[i];
          const worst = g.worst === st.key;
          return (
            <span className={cn("grid justify-items-end", worst && "font-bold text-urgent")}>
              {s.count.toLocaleString("es-AR")}
              {i > 0 && (
                <small className={cn("text-xs", worst ? "font-semibold" : "text-ink-2")}>
                  {rateLabel(g.stages, i)}
                  {worst && <span className="sr-only">, mayor caída</span>}
                </small>
              )}
            </span>
          );
        },
      }),
    ),
  ];

  const empty = !error && total.stages[0].count === 0;

  return (
    <>
      <PageHeader
        title="Métricas"
        subtitle={<p>Cuántos prospectos llegan a cada etapa. El porcentaje es sobre la etapa anterior.</p>}
      >
        <FilterBar
          label="Período"
          current={win.value}
          options={WINDOWS.map((w) => ({ key: w.value, label: w.label, href: href(dimension, w.value, current.key) }))}
        />
      </PageHeader>

      {error ? (
        <div role="alert" className="rounded-control border border-danger-line bg-danger-bg px-5 py-4 text-sm text-danger">
          <p className="font-semibold">No se pudieron leer las métricas.</p>
          <p className="mt-1">Recargá la página. Si la base es nueva, falta aplicar la migración del embudo (20261101100000).</p>
        </div>
      ) : empty ? (
        <EmptyState
          title={win.days ? `No entraron prospectos en los últimos ${win.days} días` : "Todavía no hay prospectos"}
          detail="El embudo se arma con los prospectos que ya están en el sistema: aparece apenas entren los primeros."
        >
          {win.days ? (
            <Link href={href(dimension, "all")} className={buttonVariants({ variant: "outline" })}>
              Ver todo el período
            </Link>
          ) : (
            <Link href="/leads/search" className={buttonVariants({ variant: "default" })}>
              Buscar en el mapa
            </Link>
          )}
        </EmptyState>
      ) : (
        <>
          <section aria-labelledby="embudo-h" className="panel px-5 pt-4 pb-5 md:px-6">
            <div className="mb-4 flex flex-wrap items-start gap-x-6 gap-y-3">
              <div className="min-w-0 max-w-[68ch]">
                <h2 id="embudo-h" className="flex flex-wrap items-baseline gap-x-2.5 text-[15px] font-bold">
                  {current.label}
                  <span className="text-[13px] font-medium text-ink-2">
                    {current.stages[0].count.toLocaleString("es-AR")} {current.stages[0].count === 1 ? "prospecto" : "prospectos"}
                  </span>
                  {current.key !== ALL_KEY && (
                    <Link
                      href={href(dimension, win.value)}
                      className="inline-flex min-h-8 items-center text-[13px] font-semibold text-toldo underline underline-offset-3 max-md:min-h-11"
                    >
                      Ver todos
                    </Link>
                  )}
                </h2>
                <p className={cn("mt-1.5 text-[15px]", current.worst ? "text-ink" : "text-ink-2")}>
                  <strong className={cn("font-semibold", current.worst && "text-urgent")}>{drop.lead}</strong> {drop.detail}
                </p>
              </div>
              {action && (
                <Link href={action.href} className={cn(buttonVariants({ variant: "outline" }), "md:ml-auto")}>
                  {action.label}
                </Link>
              )}
            </div>
            <FunnelChart stages={current.stages} worst={current.worst} />
          </section>

          <section aria-labelledby="detalle-h" className="mt-6">
            <h2 id="detalle-h" className="mb-2 text-[15px] font-bold">
              Detalle por grupo
            </h2>
            <Tabs
              label="Agrupar por"
              current={dimension}
              items={(Object.keys(DIMENSIONS) as Dimension[]).map((d) => ({ key: d, label: DIMENSIONS[d], href: href(d, win.value) }))}
            />
            <DataTable
              caption={`Embudo por ${PLURAL[dimension]}. Elegí una fila para verla en el gráfico.`}
              columns={columns}
              rows={[total, ...groups]}
              rowKey={(g) => g.key}
              rowHref={(g) => href(dimension, win.value, g.key)}
              rowLabel={(g) => `Ver el embudo de ${g.label}`}
              rowCurrent={(g) => g.key === current.key}
              mobile={(g) => (
                <span className="grid gap-0.5">
                  <span className="flex items-baseline gap-2">
                    <span className="font-semibold">{g.label}</span>
                    <span className="ml-auto text-[13px] text-ink-2 tabular-nums">{g.stages[0].count} {g.stages[0].count === 1 ? "encontrado" : "encontrados"}</span>
                  </span>
                  <small className={cn("text-[13px]", g.worst ? "font-semibold text-urgent" : "text-ink-2")}>
                    {g.worst
                      ? `Mayor caída: ${g.stages.find((s) => s.key === g.worst)?.label} (${formatRate(g.stages.find((s) => s.key === g.worst)?.rate ?? null)})`
                      : g.smallSample
                        ? "Muestra chica"
                        : "Sin caída para marcar"}
                    {" · "}
                    {g.stages.find((s) => s.key === "replied")?.count ?? 0} con respuesta
                  </small>
                </span>
              )}
            />
            <p className="mt-3 max-w-[90ch] text-[13px] text-ink-2">
              Con menos de {MIN_SAMPLE} prospectos en la etapa anterior el porcentaje no es confiable y no se marca como caída. Con la etapa
              anterior en cero no hay porcentaje (—). «Fuera de orden» quiere decir que llegaron más que a la etapa anterior: alguien puede responder
              sin abrir la demo. «Reunión» cuenta las que registraste en la ficha o terminaron en venta. «Enviados» son primeros
              mensajes abiertos para mandar, no entregas confirmadas.
            </p>
          </section>
        </>
      )}
    </>
  );
}
