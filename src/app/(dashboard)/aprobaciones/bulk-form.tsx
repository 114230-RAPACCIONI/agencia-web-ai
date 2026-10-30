"use client";

import { useActionState, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { BulkState } from "./actions";

export type BulkItem = { id: string; title: string; children?: ReactNode };

type Props = {
  action: (prev: BulkState, form: FormData) => Promise<BulkState>;
  items: BulkItem[];
  /** Botones de envío: `value` llega como `decision`. */
  buttons: { value: string; label: string; variant?: "default" | "outline" }[];
  legend: string;
};

/** Lista con casillas para decidir varios ítems a la vez. Nada viene marcado de antemano. */
export function BulkForm({ action, items, buttons, legend }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  // Los ítems procesados desaparecen de la lista: solo cuentan los que siguen visibles.
  const count = items.filter((i) => checked.has(i.id)).length;
  const allOn = items.length > 0 && count === items.length;

  function toggle(id: string) {
    const next = new Set(checked);
    if (!next.delete(id)) next.add(id);
    setChecked(next);
  }

  return (
    <form action={formAction} className="space-y-3">
      <fieldset className="space-y-2">
        <legend className="sr-only">{legend}</legend>
        {items.map((it) => (
          <label key={it.id} className="panel flex cursor-pointer gap-3 p-3">
            <input
              type="checkbox"
              name="id"
              value={it.id}
              checked={checked.has(it.id)}
              onChange={() => toggle(it.id)}
              className="mt-1 size-4 shrink-0"
            />
            <span className="min-w-0 flex-1 space-y-1">
              <span className="block font-medium">{it.title}</span>
              {it.children}
            </span>
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => setChecked(allOn ? new Set() : new Set(items.map((i) => i.id)))}
        >
          {allOn ? "Desmarcar todo" : "Marcar todo"}
        </Button>
        {buttons.map((b) => (
          <Button
            key={b.value}
            type="submit"
            name="decision"
            value={b.value}
            variant={b.variant ?? "default"}
            disabled={pending || count === 0}
          >
            {pending ? "Procesando…" : `${b.label} (${count})`}
          </Button>
        ))}
      </div>
      {state?.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state && !state.error && (
        <p role="status" className="text-sm text-muted-foreground">
          Listo: {state.done ?? 0} procesados{state.failed ? `, ${state.failed} no se pudieron (revisalos uno por uno)` : ""}.
        </p>
      )}
    </form>
  );
}
