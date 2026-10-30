import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { addLead, importLeads } from "./actions";
import { AddLeadForm, ImportLeadsForm } from "./forms";

export default async function NewLeadPage() {
  await requireAdmin();
  return (
    <div className="max-w-5xl space-y-8">
      <div className="space-y-1">
        <Link href="/leads" className="text-sm text-muted-foreground transition-colors hover:text-foreground">← Prospectos</Link>
        <h1 className="text-4xl font-semibold tracking-tight">Agregar prospectos</h1>
      </div>
      <section aria-labelledby="uno" className="space-y-3">
        <h2 id="uno" className="text-lg font-semibold">Uno por uno</h2>
        <AddLeadForm action={addLead} />
      </section>
      <section aria-labelledby="csv" className="space-y-3">
        <h2 id="csv" className="text-lg font-semibold">Desde un CSV</h2>
        <ImportLeadsForm action={importLeads} />
      </section>
    </div>
  );
}
