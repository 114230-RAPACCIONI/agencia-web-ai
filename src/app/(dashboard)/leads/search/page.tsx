import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { importFound, searchLeads } from "./actions";
import { SearchLeads } from "./forms";

export default async function SearchLeadsPage() {
  await requireAdmin();
  return (
    <div className="max-w-5xl space-y-6">
      <div className="space-y-1">
        <Link href="/leads" className="text-sm text-muted-foreground transition-colors hover:text-foreground">← Prospectos</Link>
        <h1 className="text-4xl font-semibold tracking-tight">Buscar prospectos</h1>
        <p className="text-sm text-muted-foreground">
          Busca en OpenStreetMap por rubro y ciudad. Vos elegís cuáles importar.
        </p>
      </div>
      <SearchLeads search={searchLeads} save={importFound} />
    </div>
  );
}
