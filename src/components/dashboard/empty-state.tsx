import { cn } from "@/lib/utils";

/** Estado vacío: qué pasa y qué hacer. Sin ilustración. */
export function EmptyState({
  title,
  detail,
  children,
  className,
}: {
  title: string;
  detail?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid justify-items-start gap-2 rounded-frame border border-dashed border-line-strong bg-sunk px-5 py-6", className)}>
      <p className="text-[15px] font-bold">{title}</p>
      {detail && <p className="max-w-[60ch] text-sm text-ink-2">{detail}</p>}
      {children && <div className="mt-2 flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}
