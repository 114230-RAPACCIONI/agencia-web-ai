import { cn } from "@/lib/utils";

/** Una cifra con su etiqueta. Sin ícono ni tarjeta propia: se agrupan dentro de un panel. */
export function Stat({
  label,
  value,
  detail,
  urgent,
  className,
}: {
  label: string;
  value: React.ReactNode;
  detail?: React.ReactNode;
  urgent?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("grid min-w-0 content-start gap-0.5", className)}>
      <dt className="text-[13px] text-ink-2">{label}</dt>
      <dd className={cn("m-0 text-[28px] leading-tight font-bold tracking-[-0.02em] tabular-nums", urgent && "text-urgent")}>
        {value}
      </dd>
      {detail && <dd className="m-0 text-[13px] text-ink-2">{detail}</dd>}
    </div>
  );
}

/** Contenedor de Stat: una lista de definiciones en grilla. */
export function StatGroup({ children, className }: { children: React.ReactNode; className?: string }) {
  return <dl className={cn("m-0 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4", className)}>{children}</dl>;
}
