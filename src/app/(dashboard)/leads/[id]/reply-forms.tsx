"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useCallback, useRef, useState } from "react";
import { FormField } from "@/components/dashboard/form-field";
import { Button } from "@/components/ui/button";
import { REPLY_CHANNELS, channelLabel } from "@/lib/leads/reply";
import type { LeadActionState } from "./actions";

function Feedback({ state }: { state: LeadActionState }) {
  if (state?.error)
    return (
      <p role="alert" className="text-sm font-semibold text-danger">
        {state.error}
      </p>
    );
  if (state?.ok)
    return (
      <p role="status" className="text-sm font-semibold text-toldo">
        {state.ok}
      </p>
    );
  return null;
}

/**
 * Registrar a mano lo que contestó. Si falla, lo escrito queda; si sale bien, el formulario se limpia
 * y la pantalla se refresca (la acción solo revalida las rutas del prospecto).
 */
export function ReplyForm({
  action,
  defaultChannel = "whatsapp",
}: {
  action: (prev: LeadActionState, form: FormData) => Promise<LeadActionState>;
  defaultChannel?: string;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(async (prev: LeadActionState, form: FormData) => {
    const r = await action(prev, form);
    if (r?.ok) {
      formRef.current?.reset();
      router.refresh();
    }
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
      <FormField id="reply-channel" label="Por dónde respondió" className="max-w-56">
        <select name="channel" defaultValue={defaultChannel} className="field">
          {REPLY_CHANNELS.map((c) => (
            <option key={c} value={c}>
              {channelLabel(c)}
            </option>
          ))}
        </select>
      </FormField>
      <FormField id="reply-body" label="Qué respondió" hint="Copiá el texto tal cual lo mandó.">
        <textarea name="body" rows={4} maxLength={2000} required className="field h-auto! py-2.5 leading-relaxed" />
      </FormField>
      <label className="flex min-h-11 items-center gap-2.5 text-sm">
        <input type="checkbox" name="baja" className="size-4 accent-toldo" />
        Pidió que no le escribamos más (guarda la baja)
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : "Guardar respuesta"}
        </Button>
        <div aria-live="polite">
          <Feedback state={state} />
        </div>
      </div>
    </form>
  );
}

/** Dar de baja pide confirmación: guarda los contactos en la lista de bajas y descarta el prospecto. */
export function SuppressForm({ action }: { action: () => Promise<LeadActionState> }) {
  const [confirming, setConfirming] = useState(false);
  const back = useRef(false);
  const focusOnMount = useCallback((el: HTMLButtonElement | null) => el?.focus(), []);
  const [state, formAction, pending] = useActionState(async () => {
    const r = await action();
    back.current = true;
    setConfirming(false);
    return r;
  }, null);
  if (!confirming)
    return (
      <div className="grid justify-items-start gap-2 md:justify-items-end">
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
          Dar de baja
        </Button>
        <div aria-live="polite">
          <Feedback state={state} />
        </div>
      </div>
    );
  return (
    <form action={formAction} className="grid gap-2 md:justify-items-end">
      <p className="text-sm font-semibold">¿Seguro? No se le va a poder escribir más.</p>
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
        <Button
          type="submit"
          variant="destructive"
          disabled={pending}
        >
          {pending ? "Registrando…" : "Sí, dar de baja"}
        </Button>
      </div>
    </form>
  );
}

/** Un botón que corre una acción del prospecto. La acción refresca la pantalla; acá solo queda el error, si lo hay. */
export function LeadActionButton({
  action,
  label,
  pendingLabel = "Un momento…",
  variant = "outline",
  srLabel,
}: {
  action: () => Promise<LeadActionState>;
  label: string;
  pendingLabel?: string;
  variant?: "default" | "outline" | "ghost";
  /** Lo que se agrega para lectores de pantalla, ej. " a Cabañas del Bosque". */
  srLabel?: string;
}) {
  const [state, formAction, pending] = useActionState(async () => action(), null);
  return (
    <form action={formAction} className="contents">
      <Button type="submit" variant={variant} disabled={pending} className="max-md:flex-1">
        {pending ? pendingLabel : label}
        {srLabel && <span className="sr-only">{srLabel}</span>}
      </Button>
      {state?.error && (
        <p role="alert" className="basis-full text-sm font-semibold text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}
