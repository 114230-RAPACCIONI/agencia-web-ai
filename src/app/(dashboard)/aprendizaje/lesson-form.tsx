"use client";

import { ChevronRight } from "lucide-react";
import { useActionState } from "react";
import { FormField } from "@/components/dashboard/form-field";
import { SubmitButton } from "@/components/dashboard/submit-button";
import { cn } from "@/lib/utils";
import type { LessonState } from "./actions";

export function LessonForm({
  idBase,
  action,
  category,
  bad,
  good,
  full,
  className,
}: {
  idBase: string;
  action: (prev: LessonState, formData: FormData) => Promise<LessonState>;
  category: string;
  bad?: string;
  good?: string;
  /** Ya hay el máximo de reglas encendidas: el servidor la rechazaría. El aviso va una vez, arriba de la lista. */
  full?: boolean;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const id = (k: string) => `${idBase}-${k}`;
  return (
    <form action={formAction} className={cn("grid gap-3 border-t border-line pt-4", className)}>
      <div className="grid items-end gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
        <FormField
          id={id("rule")}
          label="Regla para la próxima vez"
          hint="Corta y sin datos personales. Ejemplo: «El botón pide turno, no Contactar»."
          error={state?.error}
        >
          <input name="rule" required minLength={5} maxLength={300} className="field" />
        </FormField>
        <SubmitButton pendingText="Guardando…" disabled={full} className="md:mb-[22px]">
          Convertir en regla
        </SubmitButton>
      </div>
      <details className="group/ej">
        <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-1.5 text-[13px] font-semibold text-ink-2 hover:text-ink max-md:min-h-11 [&::-webkit-details-marker]:hidden">
          <ChevronRight aria-hidden className="size-3.5 transition-transform duration-150 group-open/ej:rotate-90 motion-reduce:transition-none" />
          Ejemplos y rubro
        </summary>
        <div className="mt-2 grid gap-3 md:grid-cols-3">
          <FormField id={id("bad")} label="Ejemplo malo" optional>
            <input name="bad" maxLength={300} defaultValue={bad} className="field" />
          </FormField>
          <FormField id={id("good")} label="Ejemplo bueno" optional>
            <input name="good" maxLength={300} defaultValue={good} className="field" />
          </FormField>
          <FormField id={id("category")} label="Rubro" hint="Vacío: vale para todos.">
            <input name="category" maxLength={80} defaultValue={category} className="field" />
          </FormField>
        </div>
      </details>
    </form>
  );
}
