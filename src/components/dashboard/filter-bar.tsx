import Link from "next/link";
import { cn } from "@/lib/utils";
import { TONE_CLASS, type Tone } from "@/lib/ui/status-tone";

export type FilterOption = { key: string; label: string; href: string; count?: number; tone?: Tone };

/** Filtros en chips con contador. Son links: el filtro vive en la URL y el servidor filtra. */
export function FilterBar({
  label,
  options,
  current,
  children,
  className,
}: {
  label: string;
  options: readonly FilterOption[];
  current: string;
  /** Buscador u orden, a la derecha. */
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-3", className)}>
      <nav aria-label={label} className="relative -mx-1 flex min-w-0 gap-1.5 overflow-x-auto px-1 py-0.5">
        {options.map((o) => {
          const active = o.key === current;
          return (
            <Link
              key={o.key}
              href={o.href}
              aria-current={active ? "true" : undefined}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-2 rounded-control border px-3 text-[13px] font-semibold whitespace-nowrap transition-colors duration-150 max-md:h-11",
                active ? "border-ink bg-ink text-white" : "border-line-strong bg-surface text-ink hover:border-ink-3 hover:bg-sunk",
              )}
            >
              {o.tone && !active && (
                <i aria-hidden className={cn("size-2 rounded-[2px] bg-(--tone-solid)", TONE_CLASS[o.tone])} />
              )}
              {o.label}
              {o.count !== undefined && (
                <span className={cn("tabular-nums font-medium", active ? "text-white/80" : "text-ink-2")}>{o.count}</span>
              )}
            </Link>
          );
        })}
      </nav>
      {children && <div className="flex flex-wrap items-center gap-2 md:ml-auto">{children}</div>}
    </div>
  );
}
