"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { CATEGORY_SUGGESTIONS } from "@/lib/demos/templates";
import type { AddLeadState } from "./actions";

const input = "field";

function Field({ label, name, type = "text", required, hint, list }: { label: string; name: string; type?: string; required?: boolean; hint?: string; list?: string }) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      <input name={name} type={type} required={required} list={list} className={input} aria-describedby={hint ? `${name}-hint` : undefined} />
      {hint && <span id={`${name}-hint`} className="block text-muted-foreground">{hint}</span>}
    </label>
  );
}

function Result({ state }: { state: AddLeadState }) {
  if (!state) return null;
  return (
    <div className="space-y-1 text-sm">
      {state.error && <p role="alert" className="text-destructive">{state.error}</p>}
      {state.summary && <p role="status">{state.summary}</p>}
      {state.problems?.length ? (
        <ul className="list-disc pl-5 text-muted-foreground">
          {state.problems.map((p) => <li key={p}>{p}</li>)}
        </ul>
      ) : null}
    </div>
  );
}

export function AddLeadForm({ action }: { action: (p: AddLeadState, f: FormData) => Promise<AddLeadState> }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="panel space-y-4 p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre del negocio" name="business_name" required />
        <Field label="Rubro" name="category" list="rubros" hint="Define la plantilla de la demo. Elegí uno de la lista para poder crear la demo." />
        <datalist id="rubros">{CATEGORY_SUGGESTIONS.map((c) => <option key={c} value={c} />)}</datalist>
        <Field label="Ciudad" name="city" />
        <Field label="Provincia" name="region" />
        <Field label="Dirección" name="address" />
        <Field label="Teléfono / WhatsApp" name="phone" type="tel" />
        <Field label="Email" name="email" type="email" />
        <Field label="Web actual" name="website_url" hint="Vacío si no tiene." />
      </div>
      <Button type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar prospecto"}</Button>
      <Result state={state} />
    </form>
  );
}

export function ImportLeadsForm({ action }: { action: (p: AddLeadState, f: FormData) => Promise<AddLeadState> }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="panel space-y-4 p-5">
      <label className="block space-y-1 text-sm">
        <span className="font-medium">Archivo CSV</span>
        <input name="file" type="file" accept=".csv,text/csv" required className="block w-full text-sm file:mr-3 file:h-10 file:cursor-pointer file:rounded-control file:border file:border-[var(--glass-edge)] file:bg-white/60 file:px-4 file:text-sm file:font-medium file:transition-colors hover:file:bg-white/85" />
      </label>
      <p className="text-sm text-muted-foreground">
        Primera fila con encabezados. Columnas: nombre (obligatoria), rubro, ciudad, provincia, direccion, telefono, email, web. Máximo 500 filas. Las webs repetidas se omiten.
      </p>
      <Button type="submit" disabled={pending}>{pending ? "Importando…" : "Importar"}</Button>
      <Result state={state} />
    </form>
  );
}
