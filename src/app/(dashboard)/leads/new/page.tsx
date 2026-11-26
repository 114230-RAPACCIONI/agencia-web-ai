import Link from "next/link";
import { PageHeader } from "@/components/dashboard/page-header";
import { requireAdmin } from "@/lib/auth";
import { addLead, importLeads } from "./actions";
import { AddLeadForm, ImportLeadsForm } from "./forms";

export default async function NewLeadPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader
        back={{ href: "/leads", label: "Prospectos" }}
        title="Agregar prospectos"
        subtitle={
          <p>
            Cargá uno a mano o varios desde un CSV. Para traer negocios por rubro y ciudad,{" "}
            <Link href="/leads/search" className="font-semibold text-toldo underline underline-offset-3">
              buscalos en el mapa
            </Link>
            .
          </p>
        }
      />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]">
        <section aria-labelledby="uno" className="panel p-5 md:p-6">
          <h2 id="uno" className="mb-4 text-[15px] font-bold">
            Uno por uno
          </h2>
          <AddLeadForm action={addLead} />
        </section>
        <section aria-labelledby="csv" className="panel p-5 md:p-6">
          <h2 id="csv" className="mb-1 text-[15px] font-bold">
            Desde un CSV
          </h2>
          <ImportLeadsForm action={importLeads} />
        </section>
      </div>
    </>
  );
}
