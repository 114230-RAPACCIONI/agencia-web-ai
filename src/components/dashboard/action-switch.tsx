"use client";

import { useId, useState, useTransition } from "react";
import { cn } from "@/lib/utils";

/**
 * Interruptor que llama a una acción de servidor sin respuesta (`() => Promise<void>`). El estado
 * que manda es el que vuelve de la página: si después de la acción no cambió, avisa que no se pudo.
 */
export function ActionSwitch({
  checked,
  action,
  label,
  labelledBy,
  describedBy,
  className,
}: {
  checked: boolean;
  action: () => Promise<void>;
  /** Nombre accesible si no hay `labelledBy`. */
  label?: string;
  labelledBy?: string;
  describedBy?: string;
  className?: string;
}) {
  const [pending, start] = useTransition();
  const [wanted, setWanted] = useState<boolean | null>(null);
  const errorId = useId();
  const failed = !pending && wanted !== null && wanted !== checked;
  const shown = pending && wanted !== null ? wanted : checked;

  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <button
        type="button"
        role="switch"
        aria-checked={shown}
        aria-label={labelledBy ? undefined : label}
        aria-labelledby={labelledBy}
        aria-describedby={[describedBy, failed ? errorId : null].filter(Boolean).join(" ") || undefined}
        aria-busy={pending || undefined}
        onClick={() => {
          if (pending) return;
          setWanted(!checked);
          start(async () => {
            try {
              await action();
            } catch {
              // Sin cambio en `checked`: se muestra el aviso.
            }
          });
        }}
        className="group/switch -m-1.5 inline-grid size-11 shrink-0 cursor-pointer place-items-center rounded-control outline-none focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-solid focus-visible:outline-ink aria-busy:cursor-wait"
      >
        <span
          aria-hidden
          className={cn(
            "relative h-5 w-9 rounded-full border transition-colors duration-150 motion-reduce:transition-none",
            shown ? "border-ink bg-ink" : "border-ink-3 bg-surface",
            pending && "opacity-70",
          )}
        >
          <span
            className={cn(
              "absolute top-1/2 left-0.5 size-3.5 -translate-y-1/2 rounded-full transition-transform duration-150 ease-out motion-reduce:transition-none",
              shown ? "translate-x-4 bg-surface" : "bg-ink-3",
            )}
          />
        </span>
      </button>
      {failed && (
        <span id={errorId} role="alert" className="text-xs font-semibold text-danger">
          No se pudo cambiar. Probá de nuevo.
        </span>
      )}
    </span>
  );
}
