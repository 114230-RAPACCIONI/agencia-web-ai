"use client";

import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { Copy } from "lucide-react";
import { FormField } from "@/components/dashboard/form-field";
import { Button } from "@/components/ui/button";
import { IDEA_MAX, withVisualIdea } from "@/lib/demos/brief";
import type { DemoContent } from "@/lib/demos/content";
import { servicesToText } from "@/lib/demos/content";
import type { ActionState } from "./actions";

const area = "field h-auto! py-2.5 leading-relaxed";
type SaveState = { error?: string; saved?: boolean } | null;

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
        } catch {
          setCopied(false);
        }
      }}
    >
      <Copy aria-hidden />
      {copied ? "Copiado" : label}
    </Button>
  );
}

/**
 * El contenido de la demo. Si falla, lo escrito queda (no se usa el reseteo automático del form).
 * Cuando el contenido cambia desde afuera (IA o importación), el form vuelve a los valores nuevos.
 */
export function ContentForm({
  action,
  content,
  hasAiDraft,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  content: DemoContent;
  hasAiDraft: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [dirty, setDirty] = useState(false);
  const [state, formAction, pending] = useActionState(async (prev: SaveState, form: FormData): Promise<SaveState> => {
    const r = await action(null, form);
    return r?.error ? { error: r.error } : { saved: true };
  }, null);
  const contentKey = JSON.stringify(content);
  useEffect(() => {
    formRef.current?.reset();
  }, [contentKey]);

  const err = state?.error ?? null;
  return (
    <form
      ref={formRef}
      id="contenido-demo"
      aria-labelledby="contenido-h"
      onInput={() => setDirty(true)}
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        setDirty(false);
        startTransition(() => formAction(form));
      }}
      className="panel grid scroll-mt-20 gap-4 px-5 pt-4 pb-5"
    >
      <div className="flex flex-wrap items-baseline gap-x-2.5">
        <h2 id="contenido-h" className="text-[15px] font-bold">
          Contenido
        </h2>
        <span className="text-[13px] text-ink-2">Lo que dice la página. Todo tiene que ser verídico para este negocio.</span>
      </div>
      <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2">
        <FormField id="c-name" label="Nombre" error={err === "Falta el nombre del negocio." ? err : null}>
          <input name="businessName" defaultValue={content.businessName} maxLength={120} required className="field" />
        </FormField>
        <FormField id="c-tagline" label="Bajada" optional>
          <input name="tagline" defaultValue={content.tagline} maxLength={120} className="field" />
        </FormField>
        <FormField id="c-phone" label="Teléfono" optional>
          <input name="phone" type="tel" defaultValue={content.phone} maxLength={30} className="field" />
        </FormField>
        <FormField id="c-wa" label="WhatsApp" optional hint="Con código de país, solo números. Sin WhatsApp, el botón llama.">
          <input name="whatsapp" defaultValue={content.whatsapp} maxLength={20} inputMode="numeric" className="field" />
        </FormField>
        <FormField id="c-cta" label="Texto del botón">
          <input name="ctaLabel" defaultValue={content.ctaLabel} maxLength={40} className="field" />
        </FormField>
        <FormField id="c-address" label="Dirección" optional>
          <input name="address" defaultValue={content.address} maxLength={200} className="field" />
        </FormField>
        <FormField id="c-services" label="Servicios" hint="Uno por línea: «Nombre: descripción»." className="sm:col-span-2">
          <textarea name="services" rows={5} defaultValue={servicesToText(content.services)} className={area} />
        </FormField>
        <FormField id="c-about" label="Sobre el negocio" optional>
          <textarea name="about" rows={4} maxLength={800} defaultValue={content.about} className={area} />
        </FormField>
        <FormField id="c-hours" label="Horarios" optional>
          <textarea name="hours" rows={4} maxLength={300} defaultValue={content.hours} className={area} />
        </FormField>
        {hasAiDraft && (
          <FormField
            id="c-reason"
            label="Si corregiste el texto de la IA, ¿por qué?"
            optional
            hint="Sin datos personales. Sirve para armar reglas en Aprendizaje."
            className="sm:col-span-2"
          >
            <input name="reason" maxLength={500} className="field" />
          </FormField>
        )}
      </div>
      <label className="flex min-h-11 items-start gap-2.5 rounded-control bg-sunk px-3 py-2.5 text-sm">
        <input type="checkbox" name="reviewed" defaultChecked={content.reviewed} className="mt-0.5 size-4 shrink-0 accent-toldo" />
        <span>
          <b className="font-semibold">Revisé el contenido.</b> Todo lo que figura es verídico para este negocio: servicios, horarios y
          textos confirmados con sus datos.
        </span>
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : "Guardar"}
        </Button>
        <div aria-live="polite" className="text-sm">
          {err && err !== "Falta el nombre del negocio." && (
            <p role="alert" className="font-semibold text-danger">
              {err}
            </p>
          )}
          {!err && !pending && (dirty ? <p className="text-ink-2">Hay cambios sin guardar</p> : state?.saved && <p className="font-semibold text-toldo">Guardado</p>)}
        </div>
      </div>
    </form>
  );
}

/** Redactar el texto con IA: con la API (tope mensual) o pegando lo que respondió Claude. */
export function CopyImport({
  action,
  generate,
  prompt,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  generate: (prev: ActionState) => Promise<ActionState>;
  prompt: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const [genState, genAction, generating] = useActionState(generate, null);
  return (
    <details className="panel group px-5 py-3">
      <summary className="flex min-h-9 cursor-pointer flex-wrap items-center gap-x-2.5 text-[15px] font-bold max-md:min-h-11 max-md:py-1">
        Redactar el texto con IA
        <span className="text-[13px] font-normal text-ink-2 max-md:basis-full">Reemplaza lo de arriba y deja la demo sin revisar</span>
      </summary>
      <div className="grid gap-5 pt-3 pb-2 md:grid-cols-2">
        <form action={genAction} className="grid content-start justify-items-start gap-2">
          <h3 className="text-[13px] font-semibold">Con la API de Claude</h3>
          <p className="text-[13px] text-ink-2">Respeta el tope mensual y controla que no invente datos.</p>
          <Button type="submit" variant="outline" disabled={generating}>
            {generating ? "Generando…" : "Generar con IA"}
          </Button>
          {genState?.error && (
            <p role="alert" className="text-sm font-semibold text-danger">
              {genState.error}
            </p>
          )}
        </form>
        <form action={formAction} className="grid content-start gap-2">
          <h3 className="text-[13px] font-semibold">Pegando la respuesta de Claude</h3>
          <p className="text-[13px] text-ink-2">Copiá el pedido, pegalo en Claude Code o claude.ai y pegá acá el JSON que te devuelva.</p>
          <textarea readOnly rows={3} value={prompt} className={`${area} text-xs`} aria-label="Pedido para Claude" />
          <div>
            <CopyButton text={prompt} label="Copiar pedido" />
          </div>
          <textarea
            name="json"
            rows={5}
            required
            placeholder='{"tagline": "...", "about": "...", "ctaLabel": "...", "services": [...]}'
            className={area}
            aria-label="Respuesta de Claude (JSON)"
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="outline" disabled={pending}>
              {pending ? "Importando…" : "Importar texto"}
            </Button>
            {state?.error && (
              <p role="alert" className="text-sm font-semibold text-danger">
                {state.error}
              </p>
            )}
          </div>
        </form>
      </div>
    </details>
  );
}

export function DesignBrief({ brief }: { brief: string }) {
  const id = useId();
  const [idea, setIdea] = useState("");
  const text = withVisualIdea(brief, idea);
  return (
    <div className="grid w-full gap-2">
      <FormField
        id={`${id}-idea`}
        label="Idea visual"
        optional
        hint="Una frase con la idea central de la página. Entra en el resumen que copiás; no se guarda."
      >
        <input value={idea} onChange={(e) => setIdea(e.target.value)} maxLength={IDEA_MAX} className="field" placeholder="El calor de la madera y el fuego como hilo visual" />
      </FormField>
      <textarea readOnly rows={8} value={text} className={`${area} text-[13px]`} aria-label="Resumen para diseñar la demo" />
      <div>
        <CopyButton text={text} label="Copiar resumen" />
      </div>
    </div>
  );
}

export function AssignPage({
  action,
  options,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  options: { key: string; label: string }[];
}) {
  const [state, formAction, pending] = useActionState(action, null);
  if (!options.length) {
    return (
      <p className="text-sm text-ink-2">
        Todavía no hay una página registrada para este negocio. Cuando la sesión la registre en el código, aparece acá.
      </p>
    );
  }
  return (
    <form action={formAction} className="flex w-full flex-wrap items-end gap-2">
      <FormField id="assign-page" label="Página a medida" error={state?.error} className="min-w-0 flex-1 basis-56">
        <select name="page" required className="field" defaultValue="">
          <option value="" disabled>
            Elegir…
          </option>
          {options.map((o) => (
            <option key={o.key} value={o.key}>
              {o.label}
            </option>
          ))}
        </select>
      </FormField>
      <Button type="submit" disabled={pending} className={state?.error ? "mb-[22px]" : undefined}>
        {pending ? "Asignando…" : "Asignar página"}
      </Button>
    </form>
  );
}
