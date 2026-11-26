import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Pasos de un flujo con el actual destacado. `current` = índice del paso en curso;
 * steps.length = todo hecho; null = fuera del flujo (todo atenuado). En celular solo el paso
 * actual muestra su nombre, para que entren todos sin scroll, y abajo se lee en qué paso está y cuál sigue.
 */
export function Stepper({
  steps,
  current,
  label = "Pasos",
  className,
}: {
  steps: readonly string[];
  current: number | null;
  label?: string;
  className?: string;
}) {
  const now = current !== null && current < steps.length ? current : null;
  return (
    <div className={className}>
      <ol aria-label={label} className="relative flex gap-1 overflow-x-auto">
        {steps.map((s, i) => {
          const state = current === null ? "off" : i < current ? "done" : i === current ? "now" : "next";
          return (
            <li
              key={s}
              aria-current={state === "now" ? "step" : undefined}
              className={cn(
                "flex min-w-0 flex-1 flex-col gap-1.5 text-[13px] sm:min-w-[112px]",
                state === "now" ? "font-bold text-ink" : state === "done" ? "font-medium text-ink" : "font-medium text-ink-3",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "h-1 rounded-full",
                  state === "done" ? "bg-toldo" : state === "now" ? "bg-ink" : "bg-track",
                )}
              />
              <span className="inline-flex items-center gap-1.5">
                {state === "done" ? (
                  <Check className="size-3.5 text-toldo" strokeWidth={2.5} aria-hidden />
                ) : (
                  <span aria-hidden className="w-3.5 text-center tabular-nums">
                    {i + 1}
                  </span>
                )}
                <span className={cn(state !== "now" && "max-sm:sr-only")}>{s}</span>
                {state === "done" && <span className="sr-only">(hecho)</span>}
              </span>
            </li>
          );
        })}
      </ol>
      {now !== null && (
        <p aria-hidden className="mt-1.5 text-[13px] text-ink-2 sm:hidden">
          Paso {now + 1} de {steps.length}
          {steps[now + 1] ? `. Después: ${steps[now + 1]}.` : "."}
        </p>
      )}
    </div>
  );
}
