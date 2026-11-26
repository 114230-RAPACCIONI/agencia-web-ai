import { cn } from "@/lib/utils";
import { funnelBars } from "@/lib/ui/chart-scale";
import { rateLabel } from "@/lib/ui/metrics";

/**
 * Embudo en barras horizontales relativas a la primera etapa. La mayor caída va marcada en
 * color urgente y dicha en texto, no solo con color.
 */
export function FunnelChart<K extends string>({
  stages,
  worst,
  className,
}: {
  stages: readonly { key: K; label: string; count: number; rate: number | null }[];
  worst: K | null;
  className?: string;
}) {
  const bars = funnelBars(stages, worst);
  return (
    <ol className={cn("grid gap-1.5", className)}>
      {bars.map((b, i) => (
        <li
          key={b.key}
          className="grid grid-cols-[minmax(96px,140px)_minmax(0,1fr)_auto] items-center gap-3 text-sm max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-y-1"
        >
          <span className={cn("truncate", b.worst && "font-bold text-urgent")}>{b.label}</span>
          <svg
            viewBox="0 0 100 10"
            preserveAspectRatio="none"
            aria-hidden
            className="h-5 w-full max-md:col-span-2 max-md:row-start-2"
          >
            <rect x="0" y="0" width="100" height="10" rx="0" className="fill-track" opacity="0.55" />
            {b.width > 0 && (
              <rect
                x="0"
                y="0"
                width={Math.max(0.6, b.width * 100)}
                height="10"
                className={b.worst ? "fill-urgent" : "fill-toldo"}
              />
            )}
          </svg>
          <span className="min-w-[132px] text-right whitespace-nowrap tabular-nums max-md:min-w-0">
            <b className="font-bold">{b.count.toLocaleString("es-AR")}</b>
            {i > 0 && (
              <span className={cn("ml-2 text-[13px]", b.worst ? "font-semibold text-urgent" : "text-ink-2")}>
                {rateLabel(stages, i)}
                {b.worst && <span> · mayor caída</span>}
              </span>
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}
