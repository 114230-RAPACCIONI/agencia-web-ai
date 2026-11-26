"use client";

import { useActionState, useState } from "react";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { hoyAction, type HoyOp } from "./actions";

export type DecisionButton = {
  op: HoyOp;
  label: string;
  variant: "firma" | "default" | "outline" | "ghost";
  disabled?: boolean;
  /** Va después de los links: una salida secundaria cuando el link es la acción principal. */
  after?: boolean;
};

/**
 * Botones de la decisión del atril. Uno solo por selección y siempre en el mismo lugar del árbol:
 * así el link o el envío recién hechos siguen a la vista aunque la cola se refresque y cambien los botones.
 */
export function DecisionForm({
  buttons,
  fields,
  selKey,
  children,
}: {
  buttons: readonly DecisionButton[];
  /** Ids que necesita la acción: `id`, y `demo` o `lead` según el caso. */
  fields: Record<string, string>;
  /**
   * Fila elegida. Si se llegó sin `?sel=` (la primera de la cola), se fija en la URL antes de actuar:
   * al refrescar, la primera fila pasa a ser otra y el resultado se perdería.
   */
  selKey: string;
  /** Links secundarios que van junto a los botones. */
  children?: React.ReactNode;
}) {
  const [state, action, pending] = useActionState(hoyAction, null);
  const [last, setLast] = useState<HoyOp | null>(null);
  const btn = (b: DecisionButton) => (
    <Button key={b.op} type="submit" name="op" value={b.op} variant={b.variant} disabled={pending || b.disabled} onClick={() => setLast(b.op)}>
      {pending && last === b.op ? "Un momento…" : b.label}
    </Button>
  );
  return (
    <form
      action={action}
      onSubmit={() => {
        const url = new URL(window.location.href);
        if (url.searchParams.get("sel") !== selKey) {
          url.searchParams.set("sel", selKey);
          // Con estado null Next sincroniza su router con la URL nueva (con su propio estado la ignora).
          window.history.replaceState(null, "", url);
        }
      }}
      className="grid gap-3"
    >
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {(buttons.length > 0 || children) && (
        <div className="flex flex-wrap items-center gap-2">
          {buttons.filter((b) => !b.after).map(btn)}
          {children}
          {buttons.filter((b) => b.after).map(btn)}
        </div>
      )}
      <div aria-live="polite" className="empty:hidden">
        {state?.error && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {state.error}
          </p>
        )}
        {state?.done && !state.error && <p className="text-sm font-semibold">{state.done}</p>}
        {state?.link && (
          <div className="mt-2 grid gap-1 rounded-control bg-sunk p-3">
            <label htmlFor="hoy-link" className="text-xs text-ink-2">
              Link público de la demo. Anda cuando subas el sitio (npm run demos:subir).
            </label>
            <input id="hoy-link" readOnly value={state.link} onFocus={(e) => e.currentTarget.select()} className="field text-sm" />
          </div>
        )}
        {state?.href && (
          <p className="mt-2 text-sm">
            <a
              href={state.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-toldo underline underline-offset-3"
            >
              Abrir y mandar ahora <ExternalLink className="size-4" aria-hidden />
            </a>
            <span className="block text-ink-2">Si cerrás esta pantalla sin abrirlo, el link se pierde y hay que redactar otro mensaje.</span>
          </p>
        )}
      </div>
    </form>
  );
}
