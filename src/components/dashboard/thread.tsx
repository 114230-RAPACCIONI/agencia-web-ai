import { LINK_MARK } from "@/lib/outreach/message";
import { cn } from "@/lib/utils";

export type ThreadMessage = {
  id: string;
  direction: "inbound" | "outbound";
  body: string;
  /** Fecha ya formateada para mostrar. */
  when: string;
  /** "WhatsApp", "Email"… */
  channel?: string;
  /** Nuestro, sin confirmar que salió. */
  unconfirmed?: boolean;
};

/** Hilo de una conversación: lo que mandamos a la derecha y lo que contestó, a la izquierda. */
export function Thread({
  messages,
  them,
  className,
}: {
  messages: readonly ThreadMessage[];
  /** Nombre del negocio, para decir quién habla. */
  them: string;
  className?: string;
}) {
  return (
    <ol className={cn("grid gap-3", className)}>
      {messages.map((m) => {
        const mine = m.direction === "outbound";
        return (
          <li key={m.id} className={cn("grid max-w-[min(560px,88%)] gap-1", mine ? "justify-self-end" : "justify-self-start")}>
            <p className={cn("text-xs text-ink-2", mine && "text-right")}>
              <span className="font-semibold text-ink">{mine ? "Nosotros" : them}</span>
              {m.channel && ` · ${m.channel}`} · {m.when}
              {m.unconfirmed && " · sin confirmar que salió"}
            </p>
            <p
              className={cn(
                "rounded-frame px-3.5 py-2.5 text-sm whitespace-pre-wrap",
                mine ? "rounded-tr-[3px] border border-line bg-surface" : "tone-resp rounded-tl-[3px] bg-(--tone-bg) text-ink",
              )}
            >
              {/* Lo enviado guarda la marca del link: el link de la demo puede cambiar si se genera uno nuevo. */}
              {m.body.split(LINK_MARK).map((part, i) => (
                <span key={i}>
                  {i > 0 && <span className="rounded-[4px] bg-sunk px-1.5 py-0.5 text-[13px] font-semibold text-toldo">link a la demo</span>}
                  {part}
                </span>
              ))}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
