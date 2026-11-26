import Link from "next/link";
import { Vidriera } from "@/components/dashboard/vidriera";
import type { ApprovalRow } from "@/lib/ui/approvals";
import { cn } from "@/lib/utils";
import { MessageBody } from "../demos/[id]/outreach-panel";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Una fila de la bandeja: la vidriera, quién es, qué se decide y para cuándo. `children` va debajo del texto. */
export function RowBody({ row, children, className }: { row: ApprovalRow; children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("grid grid-cols-[64px_minmax(0,1fr)_auto] items-start gap-x-3.5 gap-y-2 py-3 pr-4 max-md:grid-cols-[minmax(0,1fr)]", className)}>
      <span aria-hidden className="pt-0.5 max-md:hidden">
        <Vidriera state={row.shop} src={row.thumb} className="w-[64px]" />
      </span>
      <div className="grid min-w-0 gap-0.5">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="name-display text-[17px] leading-[1.3]">{row.name}</span>
          {row.meta && <span className="text-[13px] text-ink-2">{row.meta}</span>}
        </p>
        <p className="text-[13px] text-ink-2">{row.what}</p>
        {row.detail && <p className="text-sm">{row.detail}</p>}
        {row.body && (
          <div className="mt-1.5 max-w-[72ch] rounded-control border border-line bg-sunk px-3 py-2">
            <MessageBody body={row.body} />
          </div>
        )}
        {children && <div className="mt-2">{children}</div>}
      </div>
      <div className="grid justify-items-end gap-0.5 text-right text-[13px] max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-3 max-md:text-left">
        {row.deadline && (
          <span className={cn("tabular-nums", row.deadline.urgent ? "font-semibold text-urgent" : "text-ink-2")}>{cap(row.deadline.text)}</span>
        )}
        <Link
          href={row.href}
          className="inline-flex min-h-8 items-center font-semibold text-toldo underline underline-offset-3 hover:text-ink max-md:min-h-11"
        >
          {row.hrefLabel}
          <span className="sr-only">{` de ${row.name}`}</span>
        </Link>
      </div>
    </div>
  );
}
