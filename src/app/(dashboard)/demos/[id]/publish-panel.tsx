"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import type { ActionState } from "./actions";

/** Muestra el link una sola vez: después de recargar ya no se puede recuperar. */
export function LinkPanel({
  action,
  label,
  variant = "default",
}: {
  action: (prev: ActionState) => Promise<ActionState>;
  label: string;
  variant?: "default" | "outline";
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="space-y-3">
      <Button type="submit" variant={variant} disabled={pending}>
        {pending ? "Procesando…" : label}
      </Button>
      {state?.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state?.link && (
        <div className="panel-quiet space-y-1 p-4">
          <p className="text-xs text-muted-foreground">
            Copiá el link ahora: no se vuelve a mostrar.
          </p>
          <input
            readOnly
            value={state.link}
            aria-label="Link público de la demo"
            onFocus={(e) => e.currentTarget.select()}
            className="field text-sm"
          />
        </div>
      )}
    </form>
  );
}
