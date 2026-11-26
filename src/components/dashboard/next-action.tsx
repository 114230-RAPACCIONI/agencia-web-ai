import { cn } from "@/lib/utils";
import type { ActionEmphasis } from "@/lib/ui/next-action";

/**
 * La próxima acción de la pantalla. Una sola por pantalla: el botón principal va adentro y,
 * si es una firma, con variant="firma" (ver `buttonVariantFor`).
 */
export function NextAction({
  title,
  detail,
  emphasis,
  children,
  facts,
  className,
  headingLevel = 2,
}: {
  title: string;
  detail?: React.ReactNode;
  emphasis: ActionEmphasis;
  children?: React.ReactNode;
  /** Datos que sostienen la decisión (plazo, canal, monto). */
  facts?: readonly [string, React.ReactNode][];
  className?: string;
  headingLevel?: 2 | 3;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <section
      aria-label={emphasis === "pasiva" ? "Estado" : "Próxima acción"}
      className={cn(
        "grid gap-3 rounded-frame bg-surface px-5 pt-[18px] pb-5",
        emphasis === "pasiva" ? "border border-line" : "border-[1.5px] border-ink",
        className,
      )}
    >
      {/* Sin rótulo arriba del título: el título ya dice la acción y el borde negro la marca como la próxima. */}
      <div className="grid gap-1">
        <H className="text-xl leading-tight font-bold tracking-[-0.01em]">{title}</H>
        {detail && <p className="text-sm text-ink-2">{detail}</p>}
      </div>
      {facts && facts.length > 0 && (
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          {facts.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-ink-2">{k}</dt>
              <dd className="m-0 min-w-0 wrap-anywhere">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {children && <div className="flex flex-wrap items-center gap-2 max-md:[&>*]:flex-1">{children}</div>}
    </section>
  );
}
