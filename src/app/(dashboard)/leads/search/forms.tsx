"use client";

import Link from "next/link";
import { startTransition, useActionState, useMemo, useRef, useState } from "react";
import { FormField } from "@/components/dashboard/form-field";
import { Button } from "@/components/ui/button";
import { OSM_CATEGORIES, PROVINCES } from "@/lib/leads/osm";
import { cn } from "@/lib/utils";
import type { ImportState, SearchState } from "./actions";

type Props = {
  search: (p: SearchState, f: FormData) => Promise<SearchState>;
  save: (p: ImportState, f: FormData) => Promise<ImportState>;
};

type Found = NonNullable<NonNullable<SearchState>["results"]>[number];

export function SearchLeads({ search, save }: Props) {
  const [found, searchAction, searching] = useActionState(search, null);
  return (
    <div className="grid grid-cols-1 gap-6">
      {/* Mandar desde onSubmit conserva lo elegido en el formulario (con action={fn} React lo vacía). */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(() => searchAction(data));
        }}
        className="panel grid gap-4 p-5 md:p-6"
      >
        {/* En celular la grilla se disuelve para que el filtro quede antes del botón. */}
        <div className="contents sm:grid sm:grid-cols-2 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
          <FormField id="category" label="Rubro">
            <select name="category" className="field" defaultValue="peluqueria">
              {OSM_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="city" label="Ciudad">
            <input name="city" required placeholder="Rosario" autoComplete="address-level2" className="field" />
          </FormField>
          <FormField id="province" label="Provincia" optional>
            <select name="province" className="field" defaultValue="">
              <option value="">Todo el país</option>
              {PROVINCES.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name}
                </option>
              ))}
            </select>
          </FormField>
          <Button type="submit" disabled={searching} className="max-sm:order-2 sm:justify-self-start">
            {searching ? "Buscando…" : "Buscar"}
          </Button>
        </div>
        <label className="inline-flex min-h-8 items-center gap-2 justify-self-start text-sm max-sm:order-1 max-md:min-h-11">
          <input type="checkbox" name="sin_web" defaultChecked className="size-4 accent-[var(--color-toldo)]" />
          Solo negocios sin página
        </label>
        {found?.error && (
          <p role="alert" className="rounded-control border max-sm:order-3 border-danger-line bg-danger-bg px-3 py-2 text-sm font-semibold text-danger">
            {found.error}
          </p>
        )}
      </form>

      {searching && !found?.results && <p className="text-sm text-ink-2" role="status">Buscando en OpenStreetMap…</p>}
      {/* La key reinicia la selección con cada búsqueda nueva. */}
      {found?.results && <Results key={`${found.summary ?? ""}:${found.results[0]?.osm_id ?? ""}`} found={found} save={save} />}
    </div>
  );
}

function Results({ found, save }: { found: NonNullable<SearchState>; save: Props["save"] }) {
  const results = useMemo(() => found.results ?? [], [found.results]);
  const [saved, saveAction, saving] = useActionState(save, null);
  const [picked, setPicked] = useState<Set<string>>(() => new Set(results.filter((c) => !c.exists).map((c) => c.osm_id)));
  const [imported, setImported] = useState<Set<string>>(() => new Set());
  const sent = useRef<string[]>([]);

  const free = results.filter((c) => !c.exists && !imported.has(c.osm_id));
  const allOn = free.length > 0 && free.every((c) => picked.has(c.osm_id));
  const someOn = free.some((c) => picked.has(c.osm_id));
  const count = free.filter((c) => picked.has(c.osm_id)).length;

  // Lo que se mandó y volvió sin error queda como importado, para no mandarlo dos veces.
  const [seen, setSeen] = useState<ImportState>(null);
  if (saved !== seen) {
    setSeen(saved);
    if (saved?.summary && !saved.error) {
      setImported((prev) => new Set([...prev, ...sent.current]));
      setPicked(new Set());
    }
  }

  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        sent.current = free.filter((c) => picked.has(c.osm_id)).map((c) => c.osm_id);
        startTransition(() => saveAction(data));
      }}
      className="panel overflow-clip"
      aria-labelledby="resultados-h"
    >
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-5 pt-4 pb-3">
        <h2 id="resultados-h" className="text-[15px] font-bold">
          Resultados
        </h2>
        <p role="status" className="text-[13px] text-ink-2">
          {found.summary} Son datos de OpenStreetMap: revisalos antes de contactar.
        </p>
      </div>

      <div className="relative overflow-auto border-t border-line max-md:hidden" style={{ maxHeight: "max(360px, calc(100dvh - 380px))" }}>
        <table className="data-table">
          <caption className="sr-only">Negocios encontrados. Marcá los que querés importar.</caption>
          <thead>
            <tr>
              <th scope="col" className="w-12">
                <Check
                  label="Marcar todos"
                  checked={allOn}
                  indeterminate={someOn && !allOn}
                  disabled={!free.length}
                  onChange={() => setPicked(allOn ? new Set() : new Set(free.map((c) => c.osm_id)))}
                />
              </th>
              <th scope="col">Negocio</th>
              <th scope="col">Dirección</th>
              <th scope="col">Teléfono</th>
              <th scope="col">Web</th>
            </tr>
          </thead>
          <tbody>
            {results.map((c) => (
              <ResultRow key={c.osm_id} c={c} done={imported.has(c.osm_id)} on={picked.has(c.osm_id)} toggle={toggle} />
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-line border-t border-line md:hidden">
        <li className="px-4 py-2">
          <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
            <input
              type="checkbox"
              checked={allOn}
              disabled={!free.length}
              onChange={() => setPicked(allOn ? new Set() : new Set(free.map((c) => c.osm_id)))}
              className="size-5 accent-[var(--color-toldo)]"
            />
            Marcar todos
          </label>
        </li>
        {results.map((c) => {
          const done = imported.has(c.osm_id);
          const off = c.exists || done;
          return (
            <li key={c.osm_id} className={cn(off && "bg-sunk")}>
              <label className="flex min-h-11 items-start gap-3 px-4 py-3">
                <input
                  type="checkbox"
                  checked={!off && picked.has(c.osm_id)}
                  disabled={off}
                  onChange={() => toggle(c.osm_id)}
                  aria-label={`Importar ${c.business_name}`}
                  className="mt-0.5 size-5 shrink-0 accent-[var(--color-toldo)]"
                />
                <span className="grid min-w-0 gap-0.5">
                  <span className="name-display text-[17px] leading-[1.3]">{c.business_name}</span>
                  <span className="text-[13px] text-ink-2">
                    {[c.address, c.phone ?? "sin teléfono", c.has_website ? "con web" : "sin página"].filter(Boolean).join(" · ")}
                  </span>
                  {off && <span className="text-xs font-semibold text-ink-2">{done ? "Importado recién" : "Ya cargado"}</span>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      {/* Los marcados viajan como antes: un campo `pick` por negocio con sus datos. */}
      {free
        .filter((c) => picked.has(c.osm_id))
        .map((c) => (
          <input key={c.osm_id} type="hidden" name="pick" value={JSON.stringify(c)} />
        ))}

      <div className="sticky bottom-0 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line bg-surface px-5 py-3">
        <Button type="submit" disabled={saving || count === 0}>
          {saving ? "Importando…" : count ? `Importar ${count} ${count === 1 ? "marcado" : "marcados"}` : "Importar marcados"}
        </Button>
        {saved?.error && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {saved.error}
          </p>
        )}
        {saved?.summary && (
          <p role="status" className="text-sm">
            <strong className="font-semibold">{saved.summary}</strong>{" "}
            <Link href="/leads?status=new&sort=score" className="font-semibold text-toldo underline underline-offset-3">
              Ver los nuevos
            </Link>
          </p>
        )}
      </div>
    </form>
  );
}

function ResultRow({ c, done, on, toggle }: { c: Found; done: boolean; on: boolean; toggle: (id: string) => void }) {
  const off = c.exists || done;
  return (
    <tr className={cn("relative", off ? "bg-sunk text-ink-2" : "cursor-pointer")} onClick={off ? undefined : () => toggle(c.osm_id)}>
      <td onClick={(e) => e.stopPropagation()}>
        <Check label={`Importar ${c.business_name}`} checked={!off && on} disabled={off} onChange={() => toggle(c.osm_id)} />
      </td>
      <td>
        <span className="grid">
          <span className="name-display text-[17px] leading-[1.3]">{c.business_name}</span>
          {off && <small className="text-xs font-semibold">{done ? "Importado recién" : "Ya cargado"}</small>}
        </span>
      </td>
      <td className="text-[13px]">{c.address ?? <span className="text-ink-3">—</span>}</td>
      <td className="text-[13px] whitespace-nowrap">{c.phone ?? <span className="text-ink-3">Sin teléfono</span>}</td>
      <td className="text-[13px] whitespace-nowrap">{c.has_website ? "Con web" : "Sin página"}</td>
    </tr>
  );
}

function Check({
  label,
  checked,
  indeterminate,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  onChange: () => void;
}) {
  return (
    <label className="-m-2 inline-grid size-9 cursor-pointer place-items-center rounded-control hover:bg-ink/5">
      <input
        type="checkbox"
        aria-label={label}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        ref={(el) => {
          if (el) el.indeterminate = !!indeterminate;
        }}
        className="size-4 accent-[var(--color-toldo)]"
      />
    </label>
  );
}
