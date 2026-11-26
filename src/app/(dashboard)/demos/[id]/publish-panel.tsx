"use client";

import { useActionState, useCallback, useRef, useState } from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ActionState } from "./actions";

/** Publicar o generar un link nuevo. El link queda a la vista en el bloque "Link público". */
export function LinkPanel({
  action,
  label,
  pendingText,
  variant = "default",
}: {
  action: (prev: ActionState) => Promise<ActionState>;
  label: string;
  pendingText: string;
  variant?: "default" | "outline" | "firma";
}) {
  const [state, formAction, pending] = useActionState(async (prev: ActionState) => action(prev), null);
  return (
    <form action={formAction} className="grid justify-items-start gap-2">
      <Button type="submit" variant={variant} disabled={pending}>
        {pending ? pendingText : label}
      </Button>
      {state?.error && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}

/** El link fijo de la demo, para copiar. */
export function SiteLink({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex gap-2 max-md:flex-col">
      <label htmlFor="demo-link" className="sr-only">
        Link público de la demo
      </label>
      <input id="demo-link" readOnly value={link} onFocus={(e) => e.currentTarget.select()} className="field min-w-0 flex-1 text-sm" />
      <Button
        type="button"
        variant="outline"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(link);
            setCopied(true);
          } catch {
            setCopied(false);
          }
        }}
      >
        <Copy aria-hidden />
        <span aria-live="polite">{copied ? "Copiado" : "Copiar link"}</span>
      </Button>
    </div>
  );
}

/** Revocar pide confirmación: la demo sale de la web en la próxima subida. */
export function RevokeForm({ action }: { action: () => Promise<void> }) {
  const [confirming, setConfirming] = useState(false);
  const back = useRef(false);
  const focusOnMount = useCallback((el: HTMLButtonElement | null) => el?.focus(), []);
  const [, formAction, pending] = useActionState(async () => {
    await action();
    return null;
  }, null);
  if (!confirming)
    return (
      <Button
        type="button"
        variant="destructive"
        ref={(el: HTMLButtonElement | null) => {
          if (el && back.current) {
            back.current = false;
            el.focus();
          }
        }}
        onClick={() => setConfirming(true)}
      >
        Revocar el link
      </Button>
    );
  return (
    <form action={formAction} className="grid gap-2 md:justify-items-end">
      <p className="text-sm font-semibold">¿Seguro? Esta demo no se vuelve a publicar.</p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="ghost"
          disabled={pending}
          ref={focusOnMount}
          onClick={() => {
            back.current = true;
            setConfirming(false);
          }}
        >
          Cancelar
        </Button>
        <Button type="submit" variant="destructive" disabled={pending}>
          {pending ? "Revocando…" : "Sí, revocar"}
        </Button>
      </div>
    </form>
  );
}
