"use client";

import Link from "next/link";
import { startTransition, useActionState } from "react";
import { FormField } from "@/components/dashboard/form-field";
import { Button } from "@/components/ui/button";
import { CATEGORY_SUGGESTIONS } from "@/lib/demos/templates";
import type { AddLeadState } from "./actions";

type Action = (p: AddLeadState, f: FormData) => Promise<AddLeadState>;

/*
 * Con `action={fn}` React vacía el formulario al terminar, y un error borraría lo escrito.
 * Mandando desde onSubmit el formulario conserva lo que cargó el admin.
 */
function submitKeeping(run: (f: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => run(data));
  };
}

function Group({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-4 border-t border-line pt-4 first:border-t-0 first:pt-0 sm:grid-cols-2">
      <legend className="float-left mb-1 w-full text-xs font-bold tracking-[0.04em] text-ink-2 uppercase sm:col-span-2">{legend}</legend>
      {children}
    </fieldset>
  );
}

function Result({ state }: { state: AddLeadState }) {
  if (!state) return null;
  return (
    <div className="grid gap-1.5 text-sm">
      {state.error && (
        <p role="alert" className="rounded-control border border-danger-line bg-danger-bg px-3 py-2 font-semibold text-danger">
          {state.error}
        </p>
      )}
      {state.summary && (
        <p role="status" className="rounded-control bg-sunk px-3 py-2">
          <strong className="font-semibold">{state.summary}</strong>{" "}
          <Link href="/leads" className="font-semibold text-toldo underline underline-offset-3">
            Ver prospectos
          </Link>
        </p>
      )}
      {state.problems?.length ? (
        <ul className="list-disc pl-5 text-[13px] text-ink-2">
          {state.problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function AddLeadForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form onSubmit={submitKeeping(formAction)} className="grid gap-5">
      <Group legend="Negocio">
        <FormField id="business_name" label="Nombre del negocio">
          <input name="business_name" required autoComplete="organization" className="field" />
        </FormField>
        <FormField id="category" label="Rubro" optional hint="Define la plantilla de la demo. Elegí uno de la lista para poder crearla.">
          <input name="category" list="rubros" className="field" />
        </FormField>
        <datalist id="rubros">
          {CATEGORY_SUGGESTIONS.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </Group>
      <Group legend="Dónde está">
        <FormField id="city" label="Ciudad" optional>
          <input name="city" className="field" />
        </FormField>
        <FormField id="region" label="Provincia" optional>
          <input name="region" className="field" />
        </FormField>
        <FormField id="address" label="Dirección" optional className="sm:col-span-2">
          <input name="address" autoComplete="street-address" className="field" />
        </FormField>
      </Group>
      <Group legend="Contacto">
        <FormField id="phone" label="Teléfono o WhatsApp" optional>
          <input name="phone" type="tel" className="field" />
        </FormField>
        <FormField id="email" label="Email" optional>
          <input name="email" type="email" className="field" />
        </FormField>
        <FormField id="website_url" label="Web actual" optional hint="Vacío si no tiene. Si es solo Instagram o Facebook, cuenta como sin página." className="sm:col-span-2">
          <input name="website_url" inputMode="url" className="field" />
        </FormField>
      </Group>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : "Guardar y abrir la ficha"}
        </Button>
      </div>
      <Result state={state} />
    </form>
  );
}

export function ImportLeadsForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form onSubmit={submitKeeping(formAction)} className="grid gap-4">
      <p className="text-[13px] text-ink-2">
        La primera fila lleva los encabezados. Columnas: <b className="font-semibold text-ink">nombre</b> (obligatoria), rubro, ciudad, provincia,
        direccion, telefono, email y web. Hasta 500 filas y 200 KB. Las webs repetidas se omiten.
      </p>
      <FormField id="file" label="Archivo CSV">
        <input
          name="file"
          type="file"
          accept=".csv,text/csv"
          required
          className="block w-full text-sm text-ink-2 file:mr-3 file:h-9 file:cursor-pointer file:rounded-control file:border file:border-line-strong file:bg-surface file:px-3.5 file:text-sm file:font-semibold file:text-ink hover:file:bg-sunk max-md:file:h-11"
        />
      </FormField>
      <div>
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? "Importando…" : "Importar"}
        </Button>
      </div>
      <Result state={state} />
    </form>
  );
}
