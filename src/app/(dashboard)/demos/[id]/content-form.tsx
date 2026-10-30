"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import type { DemoContent } from "@/lib/demos/content";
import { servicesToText } from "@/lib/demos/content";
import type { ActionState } from "./actions";

const input = "field";
const area = "w-full field py-2 text-sm";

export function ContentForm({
  action,
  content,
  hasAiDraft,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  content: DemoContent;
  hasAiDraft: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form
      action={formAction}
      className="panel space-y-4 p-6"
    >
      <h2 className="text-lg font-semibold">Contenido</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="block text-xs text-muted-foreground">Nombre</span>
          <input
            name="businessName"
            defaultValue={content.businessName}
            maxLength={120}
            required
            className={input}
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="block text-xs text-muted-foreground">Bajada</span>
          <input
            name="tagline"
            defaultValue={content.tagline}
            maxLength={120}
            className={input}
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="block text-xs text-muted-foreground">Teléfono</span>
          <input
            name="phone"
            defaultValue={content.phone}
            maxLength={30}
            className={input}
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="block text-xs text-muted-foreground">
            WhatsApp (con código de país, solo números; opcional)
          </span>
          <input
            name="whatsapp"
            defaultValue={content.whatsapp}
            maxLength={20}
            inputMode="numeric"
            className={input}
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="block text-xs text-muted-foreground">
            Texto del botón
          </span>
          <input
            name="ctaLabel"
            defaultValue={content.ctaLabel}
            maxLength={40}
            className={input}
          />
        </label>
        <label className="space-y-1 text-sm sm:col-span-2">
          <span className="block text-xs text-muted-foreground">Dirección</span>
          <input
            name="address"
            defaultValue={content.address}
            maxLength={200}
            className={input}
          />
        </label>
      </div>
      <label className="block space-y-1 text-sm">
        <span className="block text-xs text-muted-foreground">
          Servicios (uno por línea, &quot;Nombre: descripción&quot;)
        </span>
        <textarea
          name="services"
          rows={5}
          defaultValue={servicesToText(content.services)}
          className={area}
        />
      </label>
      <label className="block space-y-1 text-sm">
        <span className="block text-xs text-muted-foreground">
          Sobre el negocio
        </span>
        <textarea
          name="about"
          rows={4}
          maxLength={800}
          defaultValue={content.about}
          className={area}
        />
      </label>
      <label className="block space-y-1 text-sm">
        <span className="block text-xs text-muted-foreground">Horarios</span>
        <textarea
          name="hours"
          rows={2}
          maxLength={300}
          defaultValue={content.hours}
          className={area}
        />
      </label>
      {hasAiDraft && (
        <label className="block space-y-1 text-sm">
          <span className="block text-xs text-muted-foreground">
            Si corregiste el texto de la IA, ¿por qué? (opcional, sin datos
            personales; sirve para armar reglas)
          </span>
          <input name="reason" maxLength={500} className={input} />
        </label>
      )}
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          name="reviewed"
          defaultChecked={content.reviewed}
          className="mt-1"
        />
        <span>
          Revisé el contenido: todo lo que figura es verídico para este negocio
          (los servicios de ejemplo son genéricos del rubro y hay que
          confirmarlos).
        </span>
      </label>
      {state?.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Guardando…" : "Guardar"}
      </Button>
    </form>
  );
}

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
  const [copied, setCopied] = useState(false);
  return (
    <div className="space-y-4">
      <form
        action={genAction}
        className="panel space-y-3 p-6"
      >
        <h2 className="text-lg font-semibold">Generar con IA</h2>
        <p className="text-sm text-muted-foreground">
          Redacta el texto con la API de Claude. Respeta el tope mensual, valida
          que no invente datos y la demo queda sin revisar.
        </p>
        {genState?.error && (
          <p role="alert" className="text-sm text-destructive">
            {genState.error}
          </p>
        )}
        <Button type="submit" disabled={generating}>
          {generating ? "Generando…" : "Generar con IA"}
        </Button>
      </form>
      <form
        action={formAction}
        className="panel space-y-3 p-6"
      >
        <h2 className="text-lg font-semibold">Texto con Claude</h2>
        <p className="text-sm text-muted-foreground">
          1) Copiá el pedido y pegalo en Claude (Claude Code o claude.ai). 2)
          Pegá acá la respuesta en JSON. Se valida que no traiga datos
          inventados y la demo queda sin revisar.
        </p>
        <textarea
          readOnly
          rows={4}
          value={prompt}
          className={area}
          aria-label="Pedido para Claude"
        />
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(prompt);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? "Copiado" : "Copiar pedido"}
        </Button>
        <textarea
          name="json"
          rows={6}
          required
          placeholder='{"tagline": "...", "about": "...", "ctaLabel": "...", "services": [...]}'
          className={area}
          aria-label="Respuesta de Claude (JSON)"
        />
        {state?.error && (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "Importando…" : "Importar texto"}
        </Button>
      </form>
    </div>
  );
}

export function GenerateDesign({
  generate,
  regenerate = false,
}: {
  generate: (prev: ActionState) => Promise<ActionState>;
  regenerate?: boolean;
}) {
  const [state, action, pending] = useActionState(generate, null);
  return (
    <form action={action} className="space-y-2">
      {state?.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" variant={regenerate ? "outline" : "default"} disabled={pending}>
        {pending ? "Generando diseño…" : regenerate ? "Regenerar diseño" : "Generar diseño con IA"}
      </Button>
    </form>
  );
}
