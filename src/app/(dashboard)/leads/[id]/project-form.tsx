"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { CURRENCIES } from "@/lib/projects/input";
import type { LeadActionState } from "./actions";

export function ProjectForm({
  action,
}: {
  action: (prev: LeadActionState, form: FormData) => Promise<LeadActionState>;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="space-y-3">
      <label className="block space-y-1 text-sm">
        <span className="block text-xs text-muted-foreground">Nombre del proyecto</span>
        <input name="name" required maxLength={120} className="field" />
      </label>
      <div className="flex flex-wrap gap-3">
        <label className="space-y-1 text-sm">
          <span className="block text-xs text-muted-foreground">Precio</span>
          <input
            name="price"
            required
            inputMode="decimal"
            className="h-10 w-40 field tabular-nums"
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="block text-xs text-muted-foreground">Moneda</span>
          <select name="currency" defaultValue="ARS" className="field">
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block space-y-1 text-sm">
        <span className="block text-xs text-muted-foreground">Qué incluye (alcance, plazos, condiciones)</span>
        <textarea name="notes" rows={4} maxLength={2000} className="field h-auto! py-2.5 leading-relaxed" />
      </label>
      <Button type="submit" disabled={pending}>
        {pending ? "Guardando…" : "Guardar propuesta"}
      </Button>
      {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm">{state.ok}</p>}
    </form>
  );
}
