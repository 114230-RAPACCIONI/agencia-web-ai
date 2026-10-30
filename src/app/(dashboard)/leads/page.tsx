import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import {
  LEAD_STATUSES,
  isLeadStatus,
  sanitizeSearch,
  statusLabel,
} from "@/lib/leads/status";
import { recalcScores } from "./actions";

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; sort?: string }>;
}) {
  const { q = "", status, sort } = await searchParams;
  const { supabase } = await requireAdmin();

  let query = supabase
    .from("leads")
    .select("id,business_name,city,category,status,score,has_website")
    .order(sort === "score" ? "score" : "created_at", { ascending: false, nullsFirst: false })
    .limit(100);
  const term = sanitizeSearch(q);
  if (term) query = query.ilike("business_name", `%${term}%`);
  if (isLeadStatus(status)) query = query.eq("status", status);
  const { data: leads, error } = await query;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl font-semibold tracking-tight">Prospectos</h1>
        <div className="flex flex-wrap items-center gap-2">
          <form action={recalcScores}>
            <Button type="submit" variant="outline">
              Recalcular scores
            </Button>
          </form>
          <Link
            href="/leads/search"
            className={buttonVariants({ variant: "outline" })}
          >
            Buscar en el mapa
          </Link>
          <Link
            href="/leads/new"
            className={buttonVariants()}
          >
            Agregar prospectos
          </Link>
        </div>
      </div>

      <form className="panel flex flex-wrap gap-2 p-3" role="search">
        <input
          name="q"
          defaultValue={q}
          placeholder="Buscar por nombre"
          aria-label="Buscar por nombre"
          className="field min-w-48 flex-1"
        />
        <select
          name="status"
          defaultValue={isLeadStatus(status) ? status : ""}
          aria-label="Estado"
          className="field w-auto!"
        >
          <option value="">Todos los estados</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </select>
        <Button type="submit">Filtrar</Button>
      </form>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          No se pudieron cargar los prospectos.
        </p>
      ) : !leads?.length ? (
        <p className="text-sm text-muted-foreground">
          Sin resultados.{" "}
          <Link href="/leads/new" className="font-medium text-copper-ink underline">Agregar prospectos</Link>
        </p>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Negocio</th>
                <th>Ciudad</th>
                <th>Rubro</th>
                <th>Web</th>
                <th>
                  <Link
                    href={{ query: { q, ...(isLeadStatus(status) ? { status } : {}), ...(sort === "score" ? {} : { sort: "score" }) } }}
                    className="hover:underline"
                  >
                    Score {sort === "score" ? "↓" : ""}
                  </Link>
                </th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id}>
                  <td>
                    <Link href={`/leads/${l.id}`} className="hover:underline">
                      {l.business_name}
                    </Link>
                  </td>
                  <td>{l.city ?? "—"}</td>
                  <td>{l.category ?? "—"}</td>
                  <td>
                    {l.has_website == null ? "—" : l.has_website ? "Sí" : "No"}
                  </td>
                  <td className="tabular-nums">{l.score ?? "—"}</td>
                  <td>
                    <span className="chip">
                      {statusLabel(l.status)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
