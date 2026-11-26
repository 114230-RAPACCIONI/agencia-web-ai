import Link from "next/link";
import { DataTable, type Column } from "@/components/dashboard/data-table";
import { EmptyState } from "@/components/dashboard/empty-state";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { PageHeader } from "@/components/dashboard/page-header";
import { Stat, StatGroup } from "@/components/dashboard/stat";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { approvalTabHref } from "@/lib/ui/approvals";
import { PROJECT_FILTERS, countByStatus, parseProjectFilter, priceText, projectFilterHref, projectTotals } from "@/lib/ui/projects";
import { dayMonth, leadMeta } from "@/lib/ui/today";
import { cn } from "@/lib/utils";

const SHOWN = 100;
/** Los totales se calculan sobre esta cantidad; un estudio de una persona no debería pasarla. */
const READ = 1000;

type Row = {
  id: string;
  name: string;
  status: string;
  price_amount: number | null;
  currency: string;
  created_at: string;
  lead_id: string;
  leads: { business_name: string; category: string | null; city: string | null } | null;
};

const alert = "rounded-control border border-danger-line bg-danger-bg px-4 py-3 text-sm font-semibold text-danger";

export default async function ProyectosPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const filter = parseProjectFilter((await searchParams).f);
  const { supabase } = await requireAdmin();
  const [list, terms] = await Promise.all([
    supabase
      .from("projects")
      .select("id,name,status,price_amount,currency,created_at,lead_id,leads(business_name,category,city)", { count: "exact" })
      .order("created_at", { ascending: false })
      .limit(READ),
    supabase
      .from("approvals")
      .select("id", { count: "exact", head: true })
      .eq("kind", "accept_terms")
      .eq("status", "pending")
      .is("consumed_at", null),
  ]);

  const all: Row[] = list.data ?? [];
  const total = list.count ?? all.length;
  const counts = countByStatus(all);
  const totals = projectTotals(all);
  const inView = filter ? all.filter((p) => p.status === filter) : all;
  const rows = inView.slice(0, SHOWN);
  const pendingTerms = terms.error ? 0 : (terms.count ?? 0);

  const price = (p: Row) => priceText(p.price_amount, p.currency);
  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Proyecto",
      className: "min-w-[280px]",
      cell: (p) => (
        <span className="grid min-w-0">
          <span className="truncate font-semibold">{p.name}</span>
          <small className="truncate text-[13px] text-ink-2">
            {p.leads?.business_name ?? "—"}
            {leadMeta(p.leads?.category, p.leads?.city) && <> · {leadMeta(p.leads?.category, p.leads?.city)}</>}
          </small>
        </span>
      ),
    },
    { key: "status", header: "Estado", cell: (p) => <StatusBadge kind="project" status={p.status} /> },
    {
      key: "price",
      header: "Precio",
      align: "right",
      className: "whitespace-nowrap tabular-nums",
      cell: (p) => {
        const t = price(p);
        if (!t) return <span className="text-[13px] text-ink-3">Sin precio</span>;
        return <span className={cn("font-semibold", p.status === "cancelled" && "font-normal text-ink-3 line-through")}>{t}</span>;
      },
    },
    {
      key: "created",
      header: "Creado",
      align: "right",
      className: "text-[13px] whitespace-nowrap text-ink-2 tabular-nums",
      cell: (p) => dayMonth(p.created_at),
    },
  ];

  const options = [
    { key: "all", label: "Todos", href: projectFilterHref(null), count: all.length },
    ...PROJECT_FILTERS.map((f) => ({ key: f.key, label: f.label, href: projectFilterHref(f.key), count: counts[f.key], tone: f.tone })),
  ];

  return (
    <>
      <PageHeader
        title="Proyectos"
        subtitle={
          !list.error &&
          total > 0 && (
            <p>
              {total === 1 ? "1 proyecto" : `${total.toLocaleString("es-AR")} proyectos`}
              {pendingTerms > 0 && (
                <>
                  {" · "}
                  <Link
                    href={approvalTabHref("condiciones")}
                    className="font-semibold text-toldo underline underline-offset-3 max-md:inline-flex max-md:min-h-11 max-md:items-center"
                  >
                    {pendingTerms === 1 ? "1 condición por firmar" : `${pendingTerms} condiciones por firmar`}
                  </Link>
                </>
              )}
            </p>
          )
        }
      />

      {list.error ? (
        <p role="alert" className={alert}>
          No se pudieron cargar los proyectos. Recargá la página.
        </p>
      ) : total === 0 ? (
        <EmptyState
          title="Todavía no hay proyectos"
          detail="Se crean desde la pestaña Propuesta de un prospecto, con el precio y la moneda. Acá se suman por moneda."
        >
          <Link href="/leads" className={buttonVariants({ variant: "default" })}>
            Ir a Prospectos
          </Link>
        </EmptyState>
      ) : (
        <>
          <section aria-labelledby="totales-h" className="panel mb-5 px-5 pt-4 pb-5">
            <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 id="totales-h" className="text-[15px] font-bold">
                Total por moneda
              </h2>
              <p className="text-[13px] text-ink-2">Sin los cancelados. Vendido es lo que está en curso, en revisión o entregado.</p>
            </div>
            {totals.byCurrency.length === 0 ? (
              <p className="text-sm text-ink-2">Ningún proyecto vigente tiene precio todavía.</p>
            ) : (
              <StatGroup className="grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
                {totals.byCurrency.map((c) => (
                  <Stat
                    key={c.currency}
                    label={`En ${c.currency} · ${c.count === 1 ? "1 proyecto" : `${c.count} proyectos`}`}
                    value={priceText(c.total, c.currency)}
                    detail={
                      <span className="grid">
                        <span>
                          Vendido <b className="font-semibold text-ink tabular-nums">{priceText(c.sold, c.currency)}</b>
                        </span>
                        <span>
                          En propuesta <b className="font-semibold text-ink tabular-nums">{priceText(c.proposed, c.currency)}</b>
                        </span>
                      </span>
                    }
                  />
                ))}
                {totals.unpriced > 0 && (
                  <Stat
                    label="Sin precio"
                    value={totals.unpriced}
                    detail={totals.unpriced === 1 ? "No entra en el total." : "No entran en el total."}
                  />
                )}
              </StatGroup>
            )}
            {total > all.length && (
              <p className="mt-3 text-[13px] text-ink-2">
                Los totales suman los {all.length.toLocaleString("es-AR")} más nuevos de {total.toLocaleString("es-AR")}.
              </p>
            )}
          </section>

          <FilterBar label="Filtrar por estado" options={options} current={filter ?? "all"} className="mb-4" />

          {!rows.length ? (
            <EmptyState title="Ningún proyecto en este estado" detail="Probá con otro filtro.">
              <Link href={projectFilterHref(null)} className={buttonVariants({ variant: "outline" })}>
                Ver todos
              </Link>
            </EmptyState>
          ) : (
            <>
              <DataTable
                caption={`Proyectos${filter ? ` (${PROJECT_FILTERS.find((f) => f.key === filter)?.label.toLowerCase()})` : ""}, ${rows.length} de ${inView.length}`}
                columns={columns}
                rows={rows}
                rowKey={(p) => p.id}
                rowHref={(p) => `/leads/${p.lead_id}?tab=propuesta`}
                rowLabel={(p) => `Abrir la propuesta ${p.name} de ${p.leads?.business_name ?? "este negocio"}`}
                mobile={(p) => (
                  <span className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
                    <span className="truncate font-semibold">{p.name}</span>
                    <span className={cn("text-right text-sm font-semibold tabular-nums", !price(p) && "font-normal text-ink-3", p.status === "cancelled" && "font-normal text-ink-3 line-through")}>
                      {price(p) ?? "Sin precio"}
                    </span>
                    <span className="truncate text-[13px] text-ink-2">{p.leads?.business_name ?? "—"}</span>
                    <StatusBadge kind="project" status={p.status} className="justify-self-end" />
                  </span>
                )}
              />
              {inView.length > rows.length && (
                <p className="mt-3 text-[13px] text-ink-2">
                  Se muestran los {rows.length} más nuevos de {inView.length.toLocaleString("es-AR")}. Usá los filtros para ver los demás.
                </p>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}
