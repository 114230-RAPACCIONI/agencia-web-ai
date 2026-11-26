import Link from "next/link";
import { cn } from "@/lib/utils";
import { RevealActive } from "./reveal-active";

export type TabItem = { key: string; label: string; href: string; count?: number | string };

/** Pestañas como links (la pestaña vive en la URL), con subrayado del activo. */
export function Tabs({
  label,
  items,
  current,
  className,
  scroll = true,
}: {
  label: string;
  items: readonly TabItem[];
  current: string;
  className?: string;
  /** false: cambiar de pestaña no sube al principio de la página. */
  scroll?: boolean;
}) {
  return (
    <nav aria-label={label} className={cn("relative mb-4 flex gap-1 overflow-x-auto border-b border-line", className)}>
      {items.map((t) => {
        const active = t.key === current;
        return (
          <Link
            key={t.key}
            href={t.href}
            scroll={scroll}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative inline-flex h-[42px] shrink-0 items-center gap-1.5 px-3 text-sm whitespace-nowrap max-md:h-11",
              active
                ? "font-bold text-ink after:absolute after:inset-x-2 after:-bottom-px after:h-[3px] after:rounded-t-[2px] after:bg-ink"
                : "font-medium text-ink-2 hover:text-ink",
            )}
          >
            {t.label}
            {t.count !== undefined && <span className="text-xs font-medium text-ink-2 tabular-nums">{t.count}</span>}
          </Link>
        );
      })}
      <RevealActive current={current} />
    </nav>
  );
}
