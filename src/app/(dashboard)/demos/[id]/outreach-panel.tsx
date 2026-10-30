"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import type { OutreachState } from "./outreach-actions";

export function EditMessage({
  action,
  body,
}: {
  action: (prev: OutreachState, form: FormData) => Promise<OutreachState>;
  body: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="space-y-2">
      <textarea
        name="body"
        defaultValue={body}
        rows={6}
        maxLength={1200}
        aria-label="Texto del mensaje"
        className="field h-auto! py-2.5 leading-relaxed"
      />
      <Button type="submit" variant="outline" disabled={pending}>
        {pending ? "Guardando…" : "Guardar texto"}
      </Button>
      {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
    </form>
  );
}

/** El link armado se muestra una sola vez; el botón abre WhatsApp o el mail con el texto listo. */
export function SendButton({
  action,
  label,
  variant = "default",
}: {
  action: () => Promise<OutreachState>;
  label: string;
  variant?: "default" | "outline";
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="space-y-2">
      <Button type="submit" variant={variant} disabled={pending || !!state?.href}>
        {pending ? "Preparando…" : label}
      </Button>
      {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      {state?.href && (
        <p className="text-sm">
          Listo. Se marcó como enviado:{" "}
          <a href={state.href} target="_blank" rel="noopener noreferrer" className="font-medium text-copper-ink underline">
            abrir y mandar ahora
          </a>
          . Si cerrás esta pantalla sin abrirlo, el link se pierde y hay que redactar otro mensaje.
        </p>
      )}
    </form>
  );
}
