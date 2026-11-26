import { cn } from "@/lib/utils";
import type { SendCeiling as Ceiling } from "@/lib/ui/today";

const BAR = { ok: "bg-toldo", cerca: "bg-urgent", tope: "bg-danger" } as const;

const NOTE = {
  ok: "Techo sugerido para WhatsApp a mano",
  cerca: "Cerca del techo: más envíos arriesgan el número",
  tope: "Llegaste al techo: lo que falta, mañana",
} as const;

/** Mandados hoy contra el techo diario: el número, una barra corta y un aviso cuando se acerca. */
export function SendCeiling({ c, className }: { c: Ceiling; className?: string }) {
  return (
    <div className={cn("grid w-60 gap-1 text-[13px] text-ink-2", className)}>
      <span>Mandados hoy</span>
      <span className="tabular-nums">
        <b className="text-2xl leading-tight font-bold text-ink">{c.sent}</b> de {c.max}
      </span>
      <span
        role="meter"
        aria-label="Mandados hoy contra el techo diario"
        aria-valuemin={0}
        aria-valuemax={c.max}
        aria-valuenow={Math.min(c.sent, c.max)}
        aria-valuetext={c.text}
        className="block h-1.5 w-full justify-self-stretch overflow-hidden rounded-full bg-track"
      >
        <span className={cn("block h-full rounded-full", BAR[c.level])} style={{ width: `${Math.max(c.ratio * 100, c.sent ? 3 : 0)}%` }} />
      </span>
      <span className={cn("text-xs", c.level === "cerca" && "font-semibold text-urgent", c.level === "tope" && "font-semibold text-danger")}>{NOTE[c.level]}</span>
    </div>
  );
}
