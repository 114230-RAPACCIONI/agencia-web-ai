"use client";

import { createContext, use, useActionState, useCallback, useRef, useState } from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ActionState } from "./actions";

type LinkBox = { link: string | null; setLink: (link: string | null) => void };
const LinkContext = createContext<LinkBox | null>(null);

/**
 * Guarda el link recién creado arriba de todo el detalle. Publicar cambia la demo de "aprobada" a
 * "publicada" y con eso cambia la pantalla entera; acá el link sobrevive a ese cambio.
 */
export function LinkProvider({ children }: { children: React.ReactNode }) {
  const [link, setLink] = useState<string | null>(null);
  return <LinkContext value={{ link, setLink }}>{children}</LinkContext>;
}

/** Publicar o generar un link nuevo. El link se muestra una sola vez, en `LinkResult`. */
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
  const box = use(LinkContext);
  const [state, formAction, pending] = useActionState(async (prev: ActionState) => {
    const r = await action(prev);
    if (r?.link) box?.setLink(r.link);
    return r;
  }, null);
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

/** El link público recién creado, con la advertencia de que no se vuelve a ver. */
export function LinkResult() {
  const box = use(LinkContext);
  const [copied, setCopied] = useState(false);
  const link = box?.link;
  return (
    <div aria-live="polite" className="empty:hidden">
      {link && (
        <div className="grid gap-2 rounded-frame border-[1.5px] border-toldo bg-surface px-5 pt-4 pb-4.5">
          <label htmlFor="demo-link" className="text-[15px] font-bold">
            Link público de la demo
          </label>
          <p className="-mt-1 text-[13px] text-ink-2">Copialo ahora: no se vuelve a mostrar. Si lo perdés, generá uno nuevo.</p>
          <div className="flex gap-2 max-md:flex-col">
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
              {copied ? "Copiado" : "Copiar link"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Revocar pide confirmación: el link deja de andar enseguida. */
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
