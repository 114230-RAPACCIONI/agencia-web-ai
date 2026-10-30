"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { CATEGORY_SUGGESTIONS } from "@/lib/demos/templates";
import type { LeadActionState } from "./actions";

type Lead = {
  business_name: string;
  category: string | null;
  city: string | null;
  region: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website_url: string | null;
};

function Field({ label, name, defaultValue, type = "text", required, list, hint }: {
  label: string;
  name: string;
  defaultValue: string | null;
  type?: string;
  required?: boolean;
  list?: string;
  hint?: string;
}) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      <input name={name} type={type} required={required} list={list} defaultValue={defaultValue ?? ""} className="field" />
      {hint && <span className="block text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function EditLeadForm({ action, lead }: { action: (p: LeadActionState, f: FormData) => Promise<LeadActionState>; lead: Lead }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre del negocio" name="business_name" defaultValue={lead.business_name} required />
        <Field
          label="Rubro"
          name="category"
          defaultValue={lead.category}
          list="rubros"
          hint="Escribí el que quieras. Si no tiene plantilla, la demo se diseña a medida."
        />
        <datalist id="rubros">
          {CATEGORY_SUGGESTIONS.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <Field label="Ciudad" name="city" defaultValue={lead.city} />
        <Field label="Provincia" name="region" defaultValue={lead.region} />
        <Field label="Dirección" name="address" defaultValue={lead.address} />
        <Field label="Teléfono / WhatsApp" name="phone" type="tel" defaultValue={lead.phone} />
        <Field label="Email" name="email" type="email" defaultValue={lead.email} />
        <Field label="Web actual" name="website_url" defaultValue={lead.website_url} hint="Vacío si no tiene." />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : "Guardar cambios"}
        </Button>
        {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
        {state?.ok && <p role="status" className="text-sm">{state.ok}</p>}
      </div>
    </form>
  );
}
