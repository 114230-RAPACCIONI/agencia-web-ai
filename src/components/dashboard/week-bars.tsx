import { cn } from "@/lib/utils";
import type { WeekBar } from "@/lib/ui/learning";

const dayMonth = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", timeZone: "UTC" });
const label = (week: string) => dayMonth.format(new Date(`${week}T00:00:00Z`)).replace(".", "");

/** Columnas por semana: el alto es el porcentaje aprobado sin editar. Las semanas sin textos quedan vacías. */
export function WeekBars({ bars, className }: { bars: readonly WeekBar[]; className?: string }) {
  const summary = bars
    .map((b) => `semana del ${label(b.week)}: ${b.pct === null ? "sin textos" : `${b.pct} % (${b.untouched} de ${b.total})`}`)
    .join("; ");
  return (
    <figure className={cn("m-0", className)}>
      <div role="img" aria-label={`Aprobados sin editar por semana. ${summary}.`} className="grid grid-flow-col auto-cols-fr items-end gap-1.5">
        {bars.map((b, i) => {
          const last = i === bars.length - 1;
          return (
            <div key={b.week} className="grid justify-items-center gap-1">
              <span className={cn("text-xs tabular-nums", b.pct === null ? "text-ink-3" : last ? "font-bold" : "text-ink-2")}>
                {b.pct === null ? "—" : `${b.pct}%`}
              </span>
              <span className="relative block h-14 w-full rounded-[3px] bg-sunk">
                {b.pct !== null && (
                  <span
                    className={cn("absolute inset-x-0 bottom-0 rounded-[3px]", last ? "bg-ink" : "bg-ink-3/45")}
                    style={{ height: `${Math.max(4, b.pct)}%` }}
                  />
                )}
              </span>
              <span className={cn("text-xs whitespace-nowrap tabular-nums", last ? "font-semibold text-ink" : "text-ink-2")}>
                {last ? "Esta" : label(b.week)}
              </span>
            </div>
          );
        })}
      </div>
    </figure>
  );
}
