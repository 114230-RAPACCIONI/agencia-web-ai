"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { BulkState } from "./actions";

export type BulkRow = { id: string; label: string; children: ReactNode };

/** `done`: cómo quedan, en singular y plural ("firmada", "firmadas"). */
type BulkButton = { value: string; label: string; variant: "firma" | "default" | "outline"; done: readonly [string, string] };

/**
 * Filas con casilla y una barra fija abajo para decidir varias a la vez. Nada viene marcado.
 * Toda la fila marca y desmarca, menos sus links y botones.
 */
export function BulkForm({
  action,
  rows,
  buttons,
  legend,
  noun,
  empty,
}: {
  action: (prev: BulkState, form: FormData) => Promise<BulkState>;
  rows: readonly BulkRow[];
  /** `value` llega como `decision`. */
  buttons: readonly BulkButton[];
  legend: string;
  /** Singular, plural y género de lo que se elige: ["demo", "demos", "f"]. */
  noun: readonly [string, string, "f" | "m"];
  /** Sin filas. El formulario sigue montado para que el resultado de la última tanda quede a la vista. */
  empty: ReactNode;
}) {
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  // React vacía el formulario después de la acción: la elección se limpia con él.
  const [state, formAction, pending] = useActionState(async (prev: BulkState, form: FormData) => {
    const r = await action(prev, form);
    setChecked(new Set());
    return r;
  }, null);
  const [last, setLast] = useState<BulkButton | null>(null);
  const all = useRef<HTMLInputElement>(null);
  // Lo procesado desaparece de la lista: solo cuentan las filas que siguen.
  const count = rows.filter((r) => checked.has(r.id)).length;
  const allOn = rows.length > 0 && count === rows.length;

  useEffect(() => {
    if (all.current) all.current.indeterminate = count > 0 && !allOn;
  }, [count, allOn]);

  function toggle(id: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  const n = (k: number) => `${k} ${k === 1 ? noun[0] : noun[1]}`;
  const f = noun[2] === "f";

  return (
    <form action={formAction}>
      {rows.length === 0 ? (
        empty
      ) : (
        <>
      <fieldset className="overflow-hidden rounded-frame border border-line bg-surface">
        <legend className="sr-only">{legend}</legend>
        <div className="flex min-h-11 items-center gap-1 border-b border-line bg-sunk pr-4 text-[13px] text-ink-2">
          <label className="grid min-h-11 w-12 cursor-pointer place-items-center self-stretch">
            <input
              ref={all}
              type="checkbox"
              checked={allOn}
              onChange={() => setChecked(allOn ? new Set() : new Set(rows.map((r) => r.id)))}
              className="size-[18px] cursor-pointer accent-ink"
            />
            <span className="sr-only">{f ? "Elegir todas" : "Elegir todos"}</span>
          </label>
          <span className="tabular-nums">{n(rows.length)}</span>
        </div>
        <ul className="divide-y divide-line">
          {rows.map((r) => {
            const on = checked.has(r.id);
            return (
              <li
                key={r.id}
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest("a,button,input,label")) return;
                  toggle(r.id);
                }}
                className={cn("grid cursor-pointer grid-cols-[48px_minmax(0,1fr)]", on && "bg-[#f4f6f2] shadow-[inset_3px_0_0_var(--color-ink)]")}
              >
                <label className="grid cursor-pointer place-items-start justify-center pt-4">
                  <input
                    type="checkbox"
                    name="id"
                    value={r.id}
                    checked={on}
                    onChange={() => toggle(r.id)}
                    className="size-[18px] cursor-pointer accent-ink"
                  />
                  <span className="sr-only">Elegir {r.label}</span>
                </label>
                {r.children}
              </li>
            );
          })}
        </ul>
      </fieldset>

      <div
        className={cn(
          "sticky bottom-0 z-10 mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-frame border px-4 py-2.5 transition-colors duration-150 max-md:-mx-4 max-md:rounded-none max-md:border-x-0 max-md:pb-[max(10px,env(safe-area-inset-bottom))]",
          count ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2",
        )}
      >
        <p className="mr-auto text-sm font-semibold tabular-nums" aria-live="polite">
          {count ? `${n(count)} ${f ? "elegida" : "elegido"}${count === 1 ? "" : "s"}` : `Elegí ${f ? "una" : "uno"} o más ${noun[1]}`}
        </p>
        {count > 0 && (
          <Button type="button" variant="ghost" onClick={() => setChecked(new Set())} className="text-white/80 hover:bg-white/10 hover:text-white">
            Desmarcar
          </Button>
        )}
        {buttons.map((b) => (
          <Button
            key={b.value}
            type="submit"
            name="decision"
            value={b.value}
            variant={b.variant}
            disabled={pending || count === 0}
            onClick={() => setLast(b)}
          >
            {pending && last?.value === b.value ? "Un momento…" : count ? `${b.label} ${count}` : b.label}
          </Button>
        ))}
      </div>
        </>
      )}

      <div aria-live="polite" className="mt-2 empty:hidden">
        {state?.error && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {state.error}
          </p>
        )}
        {state && !state.error && (
          <p className="text-sm font-semibold">
            {state.done ? `Listo: ${n(state.done)} ${last ? last.done[state.done === 1 ? 0 : 1] : ""}.` : `No se procesó ${f ? "ninguna" : "ninguno"}.`}
            {state.failed ? (
              <span className="font-normal text-danger">
                {` ${n(state.failed)} no se ${state.failed === 1 ? "pudo" : "pudieron"}: ${f ? "abrilas una por una" : "abrilos uno por uno"} para ver por qué.`}
              </span>
            ) : null}
          </p>
        )}
      </div>
    </form>
  );
}
