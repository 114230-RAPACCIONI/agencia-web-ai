"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { PROJECT_STATUSES, projectStatusLabel } from "@/lib/projects/input";
import type { LeadActionState } from "./actions";

export function StatusForm({
  action,
  name,
  status,
}: {
  action: (prev: LeadActionState, form: FormData) => Promise<LeadActionState>;
  name: string;
  status: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <select
        key={status}
        name="status"
        defaultValue={status}
        aria-label={`Estado de ${name}`}
        className="field"
      >
        {PROJECT_STATUSES.map((s) => (
          <option key={s} value={s}>
            {projectStatusLabel(s)}
          </option>
        ))}
      </select>
      <Button type="submit" variant="outline" disabled={pending}>
        {pending ? "Actualizando…" : "Actualizar"}
      </Button>
      {state?.error && (
        <p role="alert" className="w-full text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
