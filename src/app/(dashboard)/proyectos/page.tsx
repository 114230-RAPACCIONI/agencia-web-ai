import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { projectStatusLabel } from "@/lib/projects/input";

export default async function ProyectosPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("projects")
    .select("id,name,status,price_amount,currency,created_at,lead_id,leads(business_name)")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">Proyectos</h1>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          No se pudieron cargar los proyectos.
        </p>
      ) : !data?.length ? (
        <p className="text-sm text-muted-foreground">
          Todavía no hay proyectos. Se crean desde el detalle de un prospecto.
        </p>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Proyecto</th>
                <th>Negocio</th>
                <th>Estado</th>
                <th>Precio</th>
                <th>Creado</th>
              </tr>
            </thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.id} className="h-[61px] hover:bg-white/50">
                  <td>
                    <Link href={`/leads/${p.lead_id}`} className="hover:underline">
                      {p.name}
                    </Link>
                  </td>
                  <td>{p.leads?.business_name ?? "—"}</td>
                  <td>
                    <span className="chip">
                      {projectStatusLabel(p.status)}
                    </span>
                  </td>
                  <td className="tabular-nums">
                    {p.currency} {Number(p.price_amount ?? 0).toLocaleString("es-AR")}
                  </td>
                  <td>{new Date(p.created_at).toLocaleDateString("es-AR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
