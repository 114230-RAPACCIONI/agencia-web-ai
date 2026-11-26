import { PageHeader } from "@/components/dashboard/page-header";
import { requireAdmin } from "@/lib/auth";
import { importFound, searchLeads } from "./actions";
import { SearchLeads } from "./forms";

export default async function SearchLeadsPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader
        back={{ href: "/leads", label: "Prospectos" }}
        title="Buscar en el mapa"
        subtitle={
          <p>
            Busca en OpenStreetMap por rubro y ciudad, y vos elegís cuáles importar. Si el nombre de la ciudad se repite en otras provincias, elegí la
            provincia.
          </p>
        }
      />
      <SearchLeads search={searchLeads} save={importFound} />
    </>
  );
}
