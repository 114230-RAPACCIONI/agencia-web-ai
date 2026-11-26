import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { DataTable, type Column } from "@/components/dashboard/data-table";
import { EmptyState } from "@/components/dashboard/empty-state";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { PageHeader } from "@/components/dashboard/page-header";
import { ScoreRamp } from "@/components/dashboard/score-ramp";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { LEAD_STATUSES, statusLabel } from "@/lib/leads/status";
import { PAGE_SIZE, SORTS, WEB_FILTERS, contactLabel, keptFields, listHref, parseListParams, rangeLine, sortLink, webLabel, type WebFilter } from "@/lib/ui/leads-list";
import { statusTone } from "@/lib/ui/status-tone";
import { dayMonth, leadMeta } from "@/lib/ui/today";
import { cn } from "@/lib/utils";
import { recalcScores } from "./actions";
import { RecalcButton } from "./recalc-button";

type Lead = {
  id: string;
  business_name: string;
  city: string | null;
  category: string | null;
  status: string;
  score: number | null;
  has_website: boolean | null;
  website_url: string | null;
  phone: string | null;
  email: string | null;
  created_at: string;
};

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; sort?: string; dir?: string; web?: string; p?: string }>;
}) {
  const p = parseListParams(await searchParams);
  const { supabase } = await requireAdmin();

  // Los contadores de los chips respetan la búsqueda y el filtro de web, no el estado.
  const counted = () => {
    let c = supabase.from("leads").select("id", { count: "exact", head: true });
    if (p.q) c = c.ilike("business_name", `%${p.q}%`);
    if (p.web === "sin") c = c.eq("has_website", false);
    if (p.web === "propia") c = c.eq("has_website", true);
    return c;
  };

  let query = supabase
    .from("leads")
    .select("id,business_name,city,category,status,score,has_website,website_url,phone,email,created_at", { count: "exact" })
    .order(SORTS[p.sort], { ascending: p.dir === "asc", nullsFirst: false })
    .order("created_at", { ascending: false })
    .range((p.page - 1) * PAGE_SIZE, p.page * PAGE_SIZE - 1);
  if (p.q) query = query.ilike("business_name", `%${p.q}%`);
  if (p.status) query = query.eq("status", p.status);
  if (p.web === "sin") query = query.eq("has_website", false);
  if (p.web === "propia") query = query.eq("has_website", true);

  const [{ data, count, error }, all, freshNoFilter, ...byStatus] = await Promise.all([
    query,
    counted(),
    supabase.from("leads").select("id", { count: "exact", head: true }),
    ...LEAD_STATUSES.map((s) => counted().eq("status", s)),
  ]);
  const leads: Lead[] = data ?? [];
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = !!(p.q || p.status || p.web);
  const nothingAtAll = !error && (freshNoFilter.count ?? 0) === 0;
  const fresh = byStatus[LEAD_STATUSES.indexOf("new")].count ?? 0;

  const columns: Column<Lead>[] = [
    {
      key: "name",
      header: "Negocio",
      sort: sortLink(p, "name"),
      className: "min-w-[240px]",
      cell: (l) => (
        <span className="grid">
          <span className="name-display text-[17px] leading-[1.3]">{l.business_name}</span>
          {l.category && <small className="text-[13px] text-ink-2 first-letter:uppercase">{l.category}</small>}
        </span>
      ),
    },
    { key: "city", header: "Ciudad", className: "text-[13px] whitespace-nowrap", cell: (l) => l.city ?? <span className="text-ink-3">—</span> },
    {
      key: "web",
      header: "Web",
      className: "text-[13px] whitespace-nowrap",
      cell: (l) => {
        const w = webLabel(l.website_url, l.has_website);
        return <span className={cn(w.own === null && "text-ink-3")}>{w.text}</span>;
      },
    },
    {
      key: "contact",
      header: "Contacto",
      className: "text-[13px] whitespace-nowrap",
      cell: (l) => {
        const c = contactLabel(l.phone, l.email);
        return <span className={cn(c === "Sin contacto" && "text-ink-3")}>{c}</span>;
      },
    },
    { key: "score", header: "Score", sort: sortLink(p, "score"), cell: (l) => <ScoreRamp score={l.score} /> },
    { key: "status", header: "Estado", cell: (l) => <StatusBadge kind="lead" status={l.status} /> },
    {
      key: "recent",
      header: "Alta",
      align: "right",
      sort: sortLink(p, "recent"),
      className: "text-[13px] whitespace-nowrap text-ink-2 tabular-nums",
      cell: (l) => dayMonth(l.created_at),
    },
  ];

  const statusOptions = [
    { key: "all", label: "Todos", href: listHref(p, { status: null }), count: all.count ?? undefined },
    ...LEAD_STATUSES.map((s, i) => ({
      key: s,
      label: statusLabel(s),
      href: listHref(p, { status: s }),
      count: byStatus[i].count ?? undefined,
      tone: statusTone("lead", s),
    })),
  ];
  const webOptions = [
    { key: "all", label: "Con y sin web", href: listHref(p, { web: null }) },
    ...(Object.keys(WEB_FILTERS) as WebFilter[]).map((w) => ({ key: w, label: WEB_FILTERS[w], href: listHref(p, { web: w }) })),
  ];

  return (
    <>
      <PageHeader
        title="Prospectos"
        subtitle={
          <p>
            {(freshNoFilter.count ?? 0).toLocaleString("es-AR")} en total
            {fresh > 0 && !p.q && !p.web && (
              <>
                {" · "}
                <Link href={listHref(p, { status: "new", sort: "score", dir: "desc" })} className="font-semibold text-toldo underline underline-offset-3 max-md:inline-flex max-md:min-h-11 max-md:items-center">
                  {fresh} {fresh === 1 ? "nuevo para validar" : "nuevos para validar"}
                </Link>
              </>
            )}
          </p>
        }
      >
        <form action={recalcScores} className="max-md:order-last">
          <RecalcButton />
        </form>
        <Link href="/leads/new" className={buttonVariants({ variant: "outline" })}>
          Agregar
        </Link>
        <Link href="/leads/search" className={cn(buttonVariants({ variant: "default" }), "max-md:order-first")}>
          Buscar en el mapa
        </Link>
      </PageHeader>

      {!nothingAtAll && (
        <div className="mb-4 grid grid-cols-1 gap-3">
          <FilterBar label="Filtrar por estado" options={statusOptions} current={p.status ?? "all"} />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <form role="search" aria-label="Buscar en la lista" action="/leads" className="flex min-w-0 gap-2 max-md:w-full">
              {keptFields(p).map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
              ))}
              <span className="relative min-w-0 flex-1 md:w-72">
                <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-3" />
                <input type="search" name="q" defaultValue={p.q} placeholder="Buscar por nombre" aria-label="Buscar por nombre" className="field pl-8" />
              </span>
              <Button type="submit" variant="outline">
                Buscar
              </Button>
            </form>
            <FilterBar label="Filtrar por web" options={webOptions} current={p.web ?? "all"} />
            {total > 0 && <p className="text-[13px] text-ink-2 md:ml-auto">{rangeLine(p.page, leads.length, total)}</p>}
          </div>
        </div>
      )}

      {error ? (
        <p role="alert" className="rounded-control border border-danger-line bg-danger-bg px-4 py-3 text-sm font-semibold text-danger">
          No se pudieron cargar los prospectos. Recargá la página.
        </p>
      ) : nothingAtAll ? (
        <EmptyState
          title="Todavía no hay prospectos"
          detail="Buscalos en el mapa por rubro y ciudad, o cargalos a mano o desde un CSV."
        >
          <Link href="/leads/search" className={buttonVariants({ variant: "default" })}>
            Buscar en el mapa
          </Link>
          <Link href="/leads/new" className={buttonVariants({ variant: "outline" })}>
            Agregar
          </Link>
        </EmptyState>
      ) : !leads.length ? (
        <EmptyState
          title={p.page > 1 ? "Esta página está vacía" : "Ningún prospecto con estos filtros"}
          detail={p.q ? `No hay negocios que se llamen como «${p.q}» con estos filtros.` : "Probá con otro estado o sacá los filtros."}
        >
          <Link href={p.page > 1 ? listHref(p) : "/leads"} className={buttonVariants({ variant: "outline" })}>
            {p.page > 1 ? "Volver a la primera página" : "Sacar los filtros"}
          </Link>
        </EmptyState>
      ) : (
        <>
          <DataTable
            caption={`Prospectos${filtered ? " filtrados" : ""}, ${rangeLine(p.page, leads.length, total).toLowerCase()}`}
            columns={columns}
            rows={leads}
            rowKey={(l) => l.id}
            rowHref={(l) => `/leads/${l.id}`}
            rowLabel={(l) => `Abrir ${l.business_name}`}
            mobile={(l) => (
              <span className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
                <span className="name-display text-[17px] leading-[1.3]">{l.business_name}</span>
                <ScoreRamp score={l.score} />
                <span className="truncate text-[13px] text-ink-2">
                  {[webLabel(l.website_url, l.has_website).text, leadMeta(l.category, l.city)].filter(Boolean).join(" · ")}
                </span>
                <StatusBadge kind="lead" status={l.status} className="justify-self-end" />
              </span>
            )}
          />
          {pages > 1 && (
            <nav aria-label="Páginas" className="mt-4 flex items-center justify-between gap-3">
              {p.page > 1 ? (
                <Link href={listHref(p, { page: p.page - 1 })} className={buttonVariants({ variant: "outline" })}>
                  <ChevronLeft aria-hidden /> Anterior
                </Link>
              ) : (
                <span />
              )}
              <span className="text-[13px] text-ink-2">
                Página {p.page} de {pages}
              </span>
              {p.page < pages ? (
                <Link href={listHref(p, { page: p.page + 1 })} className={buttonVariants({ variant: "outline" })}>
                  Siguiente <ChevronRight aria-hidden />
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </>
      )}
    </>
  );
}
