"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { OSM_CATEGORIES } from "@/lib/leads/osm";
import type { ImportState, SearchState } from "./actions";

const input = "field";

type Props = {
  search: (p: SearchState, f: FormData) => Promise<SearchState>;
  save: (p: ImportState, f: FormData) => Promise<ImportState>;
};

export function SearchLeads({ search, save }: Props) {
  const [found, searchAction, searching] = useActionState(search, null);
  const [saved, saveAction, saving] = useActionState(save, null);
  return (
    <div className="space-y-6">
      <form action={searchAction} className="panel space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Rubro</span>
            <select name="category" className={input} defaultValue="peluqueria">
              {OSM_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Ciudad (Argentina)</span>
            <input name="city" required placeholder="Rosario" className={input} />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="sin_web" defaultChecked />
          Solo negocios sin web
        </label>
        <Button type="submit" disabled={searching}>{searching ? "Buscando…" : "Buscar"}</Button>
        {found?.error && <p role="alert" className="text-sm text-destructive">{found.error}</p>}
      </form>

      {found?.results && (
        <form action={saveAction} className="panel space-y-4 p-5">
          <p role="status" className="text-sm">{found.summary} Datos de OpenStreetMap: revisalos antes de contactar.</p>
          <ul className="divide-y divide-border text-sm">
            {found.results.map((c) => (
              <li key={c.osm_id}>
                <label className="flex items-start gap-3 py-2">
                  <input
                    type="checkbox"
                    name="pick"
                    value={JSON.stringify(c)}
                    disabled={c.exists}
                    defaultChecked={!c.exists}
                    className="mt-1"
                  />
                  <span className="space-y-0.5">
                    <span className="block font-medium">
                      {c.business_name} {c.exists && <span className="font-normal text-muted-foreground">(ya cargado)</span>}
                    </span>
                    <span className="block text-muted-foreground">
                      {[c.address, c.phone ?? "sin teléfono", c.has_website ? "con web" : "sin web"].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <Button type="submit" disabled={saving}>{saving ? "Importando…" : "Importar marcados"}</Button>
          {saved?.error && <p role="alert" className="text-sm text-destructive">{saved.error}</p>}
          {saved?.summary && (
            <p role="status" className="text-sm">
              {saved.summary}{" "}
              <Link href="/leads?sort=score" className="font-medium text-copper-ink underline">Ver prospectos</Link>
            </p>
          )}
        </form>
      )}
    </div>
  );
}
