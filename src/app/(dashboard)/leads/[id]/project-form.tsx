"use client";

import { startTransition, useActionState, useRef } from "react";
import { FormField } from "@/components/dashboard/form-field";
import { Button } from "@/components/ui/button";
import { CURRENCIES } from "@/lib/projects/input";
import type { LeadActionState } from "./actions";

/** Cargar la propuesta. Si falla, lo escrito queda; si sale bien, el formulario se limpia. */
export function ProjectForm({
  action,
}: {
  action: (prev: LeadActionState, form: FormData) => Promise<LeadActionState>;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(async (prev: LeadActionState, form: FormData) => {
    const r = await action(prev, form);
    if (r?.ok) formRef.current?.reset();
    return r;
  }, null);
  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        startTransition(() => formAction(form));
      }}
      className="grid gap-3"
    >
      <FormField id="project-name" label="Nombre del proyecto" hint="Por ejemplo: «Página web con turnos online».">
        <input name="name" required maxLength={120} className="field" />
      </FormField>
      <div className="grid grid-cols-[minmax(0,1fr)_120px] gap-3 sm:max-w-sm">
        <FormField id="project-price" label="Precio">
          <input name="price" required inputMode="decimal" className="field tabular-nums" />
        </FormField>
        <FormField id="project-currency" label="Moneda">
          <select name="currency" defaultValue="ARS" className="field">
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </FormField>
      </div>
      <FormField id="project-notes" label="Qué incluye" hint="Alcance, plazos y condiciones." optional>
        <textarea name="notes" rows={4} maxLength={2000} className="field h-auto! py-2.5 leading-relaxed" />
      </FormField>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : "Guardar propuesta"}
        </Button>
        <div aria-live="polite">
          {state?.error && (
            <p role="alert" className="text-sm font-semibold text-danger">
              {state.error}
            </p>
          )}
          {state?.ok && (
            <p role="status" className="text-sm font-semibold text-toldo">
              {state.ok}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
