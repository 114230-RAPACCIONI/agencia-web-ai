import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { demoStatusLabel } from "@/lib/demos/status";
import { templateById } from "@/lib/demos/templates";

export default async function DemosPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("demos")
    .select("id,status,template,created_at,leads(business_name)")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">Demos</h1>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          No se pudieron cargar las demos.
        </p>
      ) : !data?.length ? (
        <p className="text-sm text-muted-foreground">
          Todavía no hay demos. Se crean desde el detalle de un prospecto.
        </p>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Negocio</th>
                <th>Plantilla</th>
                <th>Estado</th>
                <th>Creada</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.id}>
                  <td>
                    <Link href={`/demos/${d.id}`} className="hover:underline">
                      {d.leads?.business_name ?? "—"}
                    </Link>
                  </td>
                  <td>
                    {templateById(d.template)?.label ?? d.template ?? "—"}
                  </td>
                  <td>
                    <span className="chip">
                      {demoStatusLabel(d.status)}
                    </span>
                  </td>
                  <td>
                    {new Date(d.created_at).toLocaleDateString("es-AR")}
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
