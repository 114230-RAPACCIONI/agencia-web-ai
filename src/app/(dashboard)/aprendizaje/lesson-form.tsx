"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import type { LessonState } from "./actions";

const input = "field";

export function LessonForm({
  action,
  category,
  bad,
  good,
}: {
  action: (prev: LessonState, formData: FormData) => Promise<LessonState>;
  category: string;
  bad?: string;
  good?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="space-y-3">
      <label className="block space-y-1 text-sm">
        <span className="block text-xs text-muted-foreground">
          Regla corta (sin datos personales)
        </span>
        <input name="rule" required minLength={5} maxLength={300} className={input} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1 text-sm">
          <span className="block text-xs text-muted-foreground">Ejemplo malo (opcional)</span>
          <input name="bad" maxLength={300} defaultValue={bad} className={input} />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="block text-xs text-muted-foreground">Ejemplo bueno (opcional)</span>
          <input name="good" maxLength={300} defaultValue={good} className={input} />
        </label>
      </div>
      <label className="block space-y-1 text-sm">
        <span className="block text-xs text-muted-foreground">
          Rubro (vacío = todos)
        </span>
        <input name="category" maxLength={80} defaultValue={category} className={input} />
      </label>
      {state?.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Guardando…" : "Convertir en regla"}
      </Button>
    </form>
  );
}
