import Link from "next/link";
import { cn } from "@/lib/utils";
import { stackSegments } from "@/lib/ui/chart-scale";
import { TONE_CLASS, type Tone } from "@/lib/ui/status-tone";

export type StackItem = { key: string; label: string; value: number; tone: Tone; href?: string };

/** Barra apilada por estado con leyenda. La leyenda lleva los números y los links. */
export function StackedBar({
  items,
  label,
  className,
}: {
  items: readonly StackItem[];
  label: string;
  className?: string;
}) {
  const segs = stackSegments(items);
  const total = items.reduce((s, i) => s + Math.max(0, i.value), 0);
  return (
    <figure className={cn("m-0", className)}>
      <svg
        viewBox="0 0 100 10"
        preserveAspectRatio="none"
        role="img"
        aria-label={`${label}: ${items.map((i) => `${i.label} ${i.value}`).join(", ")}`}
        className="block h-7 w-full overflow-hidden rounded-[5px]"
      >
        {total === 0 ? (
          <rect width="100" height="10" className="fill-track" />
        ) : (
          segs.map((s, i) =>
            s.pct > 0 ? (
              <rect
                key={s.key}
                x={s.start}
                y="0"
                width={s.pct}
                height="10"
                fill="var(--tone-solid)"
                stroke="var(--color-surface)"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
                className={TONE_CLASS[items[i].tone]}
              />
            ) : null,
          )
        )}
      </svg>
      <ul className="m-0 mt-3 grid list-none grid-cols-[repeat(auto-fill,minmax(148px,1fr))] gap-x-4 gap-y-1 p-0 text-[13px]">
        {items.map((it) => {
          const body = (
            <>
              <i aria-hidden className={cn("size-2.5 shrink-0 rounded-[2px] bg-(--tone-solid)", TONE_CLASS[it.tone])} />
              <span className="min-w-0 truncate">{it.label}</span>
              <b className="ml-auto font-semibold tabular-nums">{it.value}</b>
            </>
          );
          return (
            <li key={it.key}>
              {it.href ? (
                <Link href={it.href} className="flex min-h-8 items-center gap-2 rounded-[4px] px-1 hover:bg-sunk max-md:min-h-11">
                  {body}
                </Link>
              ) : (
                <span className="flex min-h-8 items-center gap-2 px-1">{body}</span>
              )}
            </li>
          );
        })}
      </ul>
    </figure>
  );
}
