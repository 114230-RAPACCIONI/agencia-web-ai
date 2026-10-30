"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { REPLY_CHANNELS, channelLabel } from "@/lib/leads/reply";
import type { LeadActionState } from "./actions";

function Feedback({ state }: { state: LeadActionState }) {
  if (state?.error) return <p role="alert" className="text-sm text-destructive">{state.error}</p>;
  if (state?.ok) return <p role="status" className="text-sm">{state.ok}</p>;
  return null;
}

export function ReplyForm({
  action,
}: {
  action: (prev: LeadActionState, form: FormData) => Promise<LeadActionState>;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="space-y-3">
      <label className="block space-y-1 text-sm">
        <span className="block text-xs text-muted-foreground">Canal</span>
        <select name="channel" defaultValue="whatsapp" className="field">
          {REPLY_CHANNELS.map((c) => (
            <option key={c} value={c}>
              {channelLabel(c)}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1 text-sm">
        <span className="block text-xs text-muted-foreground">Qué respondió</span>
        <textarea
          name="body"
          rows={4}
          maxLength={2000}
          required
          className="field h-auto! py-2.5 leading-relaxed"
        />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="baja" className="size-4" />
        Pidió que no le escribamos más (guarda la baja)
      </label>
      <Button type="submit" disabled={pending}>
        {pending ? "Guardando…" : "Guardar respuesta"}
      </Button>
      <Feedback state={state} />
    </form>
  );
}

export function SuppressForm({ action }: { action: () => Promise<LeadActionState> }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Si pidió que no le escribamos más: guarda su teléfono y email en la lista de bajas y descarta el prospecto.
      </p>
      <Button type="submit" variant="destructive" disabled={pending}>
        {pending ? "Registrando…" : "Dar de baja"}
      </Button>
      <Feedback state={state} />
    </form>
  );
}
