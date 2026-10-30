import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { cn } from "@/lib/utils";
import {
  DIMENSIONS,
  MIN_SAMPLE,
  formatRate,
  parseDimension,
  parseFunnelRows,
  sinceFor,
  summarize,
} from "@/lib/metrics/funnel";

const WINDOWS = [
  { value: "all", label: "Todo", days: null },
  { value: "30", label: "30 días", days: 30 },
  { value: "7", label: "7 días", days: 7 },
] as const;

export default async function MetricsPage({
  searchParams,
}: {
  searchParams: Promise<{ por?: string; ventana?: string }>;
}) {
  const sp = await searchParams;
  const dimension = parseDimension(sp.por);
  const win = WINDOWS.find((w) => w.value === sp.ventana) ?? WINDOWS[0];
  const since = sinceFor(win.days);

  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.rpc("funnel_by", { p_dimension: dimension, p_since: since });
  const rows = parseFunnelRows(data).map(summarize);

  const href = (por: string, ventana: string) => `/metricas?por=${por}&ventana=${ventana}`;
  const pill = (active: boolean) =>
    cn("rounded-full border px-3 py-1 text-sm", active ? "bg-foreground text-background" : "text-muted-foreground");

  return (
    <div className="max-w-5xl space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">Métricas del embudo</h1>
      <p className="text-sm text-muted-foreground">
        Conteos reales de lo que ya pasó en el sistema. El porcentaje es sobre la etapa anterior. Con menos de{" "}
        {MIN_SAMPLE} en la base el porcentaje no es confiable y no se marca como caída. «Reunión» no se registra
        todavía, por eso no aparece. «Enviado» cuenta mensajes abiertos para enviar, no entregas confirmadas.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(DIMENSIONS) as (keyof typeof DIMENSIONS)[]).map((d) => (
          <Link key={d} href={href(d, win.value)} className={pill(d === dimension)}>
            {DIMENSIONS[d]}
          </Link>
        ))}
        <span className="mx-2 text-muted-foreground">·</span>
        {WINDOWS.map((w) => (
          <Link key={w.value} href={href(dimension, w.value)} className={pill(w.value === win.value)}>
            {w.label}
          </Link>
        ))}
      </div>

      {error && <p className="text-sm text-destructive">No se pudieron leer las métricas. ¿Está aplicada la migración 20261030100000?</p>}
      {!error && !rows.length && (
        <p className="text-sm text-muted-foreground">Todavía no hay leads en este período.</p>
      )}

      {rows.map((r) => (
        <section key={r.key} className="panel space-y-3 p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">{r.label}</h2>
            {r.smallSample && (
              <span className="text-xs text-muted-foreground">Muestra chica (menos de {MIN_SAMPLE} leads)</span>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th className="py-1 pr-4 font-normal">Etapa</th>
                  <th className="py-1 pr-4 text-right font-normal">Cantidad</th>
                  <th className="py-1 text-right font-normal">Sobre la anterior</th>
                </tr>
              </thead>
              <tbody>
                {r.stages.map((s) => (
                  <tr key={s.key} className={cn("border-t", r.worst === s.key && "font-semibold")}>
                    <td className="py-1 pr-4">
                      {s.label}
                      {r.worst === s.key && <span className="ml-2 text-xs font-normal">← mayor caída</span>}
                    </td>
                    <td className="py-1 pr-4 text-right">{s.count}</td>
                    <td className="py-1 text-right">{formatRate(s.rate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
