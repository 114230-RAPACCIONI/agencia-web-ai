"use client";

import { startTransition, useActionState, useCallback, useRef, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LeadActionState } from "./actions";

export type EditableLead = {
  business_name: string;
  category: string | null;
  city: string | null;
  region: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website_url: string | null;
};

export type FieldKey = keyof EditableLead;

const FIELDS: readonly FieldKey[] = ["business_name", "category", "city", "region", "address", "phone", "email", "website_url"];

/**
 * Un dato del prospecto que se edita en el lugar. `updateLead` valida el prospecto entero, así que
 * el formulario manda el resto de los datos tal como están.
 */
export function InlineField({
  action,
  lead,
  field,
  label,
  missing,
  type = "text",
  list,
  note,
  display,
}: {
  action: (prev: LeadActionState, form: FormData) => Promise<LeadActionState>;
  lead: EditableLead;
  field: FieldKey;
  label: string;
  /** Qué se muestra si falta: "Sin email". */
  missing: string;
  type?: "text" | "email" | "tel" | "url";
  list?: string;
  note?: string;
  /** Cómo se muestra el valor, si no es el texto tal cual. */
  display?: string;
}) {
  const value = lead[field];
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const refocus = useRef(false);
  const [state, formAction, pending] = useActionState(async (prev: LeadActionState, form: FormData) => {
    const r = await action(prev, form);
    if (r?.ok) {
      refocus.current = true;
      setSaved(true);
      setEditing(false);
    }
    return r;
  }, null);
  const focusOnMount = useCallback((el: HTMLInputElement | null) => el?.focus(), []);
  const id = `campo-${field}`;
  const close = () => {
    refocus.current = true;
    setEditing(false);
  };

  if (!editing)
    return (
      <div className="grid min-h-11 grid-cols-[84px_minmax(0,1fr)_auto] items-center gap-x-3 border-line py-1 not-first:border-t">
        <dt className="text-[13px] text-ink-2">{label}</dt>
        <dd className="m-0 min-w-0 text-sm wrap-anywhere">
          {value ? display ?? value : <span className="text-ink-3">{missing}</span>}
          {note && value && <small className="block text-xs text-ink-2">{note}</small>}
          {saved && (
            <small role="status" className="block text-xs font-semibold text-toldo">
              Guardado
            </small>
          )}
        </dd>
        <dd className="m-0">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`${value ? "Editar" : "Agregar"} ${label.toLowerCase()}`}
            ref={(el: HTMLButtonElement | null) => {
              if (el && refocus.current) {
                refocus.current = false;
                el.focus();
              }
            }}
            onClick={() => {
              setSaved(false);
              setEditing(true);
            }}
          >
            {value ? <Pencil aria-hidden /> : <Plus aria-hidden />}
          </Button>
        </dd>
      </div>
    );

  const error = state?.error;
  return (
    <div className="grid gap-1.5 border-line py-2.5 not-first:border-t">
      <dt>
        <label htmlFor={id} className="text-[13px] font-semibold">
          {label}
        </label>
      </dt>
      <dd className="m-0">
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            startTransition(() => formAction(form));
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              close();
            }
          }}
        >
          {FIELDS.filter((f) => f !== field).map((f) => (
            <input key={f} type="hidden" name={f} value={lead[f] ?? ""} />
          ))}
          <input
            ref={focusOnMount}
            id={id}
            name={field}
            type={type}
            list={list}
            defaultValue={value ?? ""}
            required={field === "business_name"}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            className="field"
          />
          {error && (
            <p id={`${id}-error`} role="alert" className="text-xs font-semibold text-danger">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? "Guardando…" : "Guardar"}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={close} disabled={pending}>
              Cancelar
            </Button>
          </div>
        </form>
      </dd>
    </div>
  );
}
