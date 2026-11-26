import Link from "next/link";
import { DataTable, type Column } from "@/components/dashboard/data-table";
import { EmptyState } from "@/components/dashboard/empty-state";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { StepMeter } from "@/components/dashboard/step-meter";
import { Vidriera } from "@/components/dashboard/vidriera";
import { buttonVariants } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { parseDemoContent } from "@/lib/demos/content";
import { DEPLOY_CMD, pendingDeploy } from "@/lib/demos/site";
import {
  DEMO_FILTERS,
  approvalByMessage,
  channelStates,
  demoFilterHref,
  designLabel,
  hasDesign,
  parseDemoFilter,
  shopState,
  type DemoFilter,
} from "@/lib/ui/demos";
import { demoNextAction, type DemoNextAction } from "@/lib/ui/next-action";
import { demoThumb } from "@/lib/ui/thumbs";
import { dayMonth, leadMeta } from "@/lib/ui/today";
import { cn } from "@/lib/utils";

const LIMIT = 100;

/** Componente de servidor: se arma una vez por pedido, así que "ahora" es la hora del pedido. */
const requestTime = () => Date.now();

type Row = {
  id: string;
  status: string;
  template: string | null;
  design_spec: unknown;
  custom_page: string | null;
  content: unknown;
  created_at: string;
  expires_at: string | null;
  view_count: number;
  lead_id: string;
  leads: { business_name: string; category: string | null; city: string | null } | null;
  action: DemoNextAction;
};

export default async function DemosPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const filter = parseDemoFilter((await searchParams).f);
  const { supabase } = await requireAdmin();

  // Cada filtro se arma igual para la lista y para su contador.
  const where = <Q extends { eq: (c: "status", v: string) => Q; in: (c: "status", v: string[]) => Q; is: (c: "custom_page" | "template" | "design_spec", v: null) => Q; or: (f: string) => Q }>(
    q: Q,
    f: DemoFilter | null,
  ): Q => {
    switch (f) {
      case "diseno":
        return q.eq("status", "draft").is("custom_page", null).is("template", null).is("design_spec", null);
      case "preparacion":
        return q.eq("status", "draft").or("custom_page.not.is.null,template.not.is.null,design_spec.not.is.null");
      case "firma":
        return q.eq("status", "pending_approval");
      case "aprobada":
        return q.eq("status", "approved");
      case "publicada":
        return q.eq("status", "published");
      case "cerrada":
        return q.in("status", ["revoked", "expired"]);
      default:
        return q;
    }
  };
  const count = (f: DemoFilter | null) => where(supabase.from("demos").select("id", { count: "exact", head: true }), f);

  const [site, list, all, ...byFilter] = await Promise.all([
    // Lo que está o debería estar en el sitio: alcanza para saber si hace falta una subida.
    supabase.from("demos").select("status,public_slug,live_slug,expires_at").or("status.eq.published,live_slug.not.is.null"),
    where(
      supabase
        .from("demos")
        .select("id,status,template,design_spec,custom_page,content,created_at,expires_at,view_count,lead_id,leads(business_name,category,city)", { count: "exact" })
        .order("created_at", { ascending: false })
        .limit(LIMIT),
      filter,
    ),
    count(null),
    ...DEMO_FILTERS.map((f) => count(f.key)),
  ]);

  const demos = list.data ?? [];
  const publishedLeads = [...new Set(demos.filter((d) => d.status === "published").map((d) => d.lead_id))];
  const [convs, sendAps] = publishedLeads.length
    ? await Promise.all([
        supabase.from("conversations").select("lead_id,channel,messages(id,status,direction,created_at)").in("lead_id", publishedLeads),
        supabase.from("approvals").select("message_id,status").in("lead_id", publishedLeads).eq("kind", "send_message").is("consumed_at", null),
      ])
    : [{ data: [], error: null }, { data: [], error: null }];
  const approvals = approvalByMessage(sendAps.data ?? []);

  const rows: Row[] = demos.map((d) => ({
    ...d,
    action: demoNextAction({
      status: d.status,
      hasDesign: hasDesign(d),
      reviewed: parseDemoContent(d.content).reviewed,
      channels:
        d.status === "published"
          ? channelStates(
              (convs.data ?? []).filter((c) => c.lead_id === d.lead_id),
              approvals,
            )
          : [],
    }),
  }));

  const total = all.count ?? 0;
  const pendingDesign = byFilter[0].count ?? 0;
  const shown = filter ? (list.count ?? rows.length) : total;
  const partial = !list.error && [convs, sendAps].some((r) => r.error);
  const deploy = pendingDeploy(site.data ?? [], requestTime());
  const deployParts = [deploy.up && `${deploy.up} para subir`, deploy.down && `${deploy.down} para bajar`].filter(Boolean);

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Negocio",
      className: "min-w-[260px]",
      cell: (d) => (
        <span className="flex items-center gap-3">
          <span aria-hidden className="contents">
            <Vidriera state={shopState(d)} src={demoThumb(d.custom_page, d.template)} className="w-[64px]" />
          </span>
          <span className="grid min-w-0">
            <span className="name-display truncate text-[17px] leading-tight">{d.leads?.business_name ?? "—"}</span>
            <small className="truncate text-[13px] text-ink-2">{leadMeta(d.leads?.category, d.leads?.city) || "Sin rubro ni ciudad"}</small>
          </span>
        </span>
      ),
    },
    {
      key: "design",
      header: "Diseño",
      className: "min-w-[180px]",
      cell: (d) => {
        const l = designLabel(d);
        return l.kind ? (
          <span className="grid">
            <span className="text-[13px] font-semibold">{l.name}</span>
            <small className="text-xs text-ink-2">{l.kind}</small>
          </span>
        ) : (
          <span className="text-[13px] text-ink-3">{l.name}</span>
        );
      },
    },
    { key: "status", header: "Estado", cell: (d) => <StatusBadge kind="demo" status={d.status} /> },
    {
      key: "next",
      header: "Próximo paso",
      className: "min-w-[220px]",
      cell: (d) => (
        <span className="grid gap-1">
          <StepMeter step={d.action.step} />
          <span className={cn("text-[13px]", d.action.emphasis === "pasiva" ? "text-ink-2" : "font-semibold", d.action.emphasis === "firma" && "text-[#4a2d91]")}>
            {d.action.title}
          </span>
        </span>
      ),
    },
    {
      key: "views",
      header: "Aperturas",
      align: "right",
      className: "text-[13px] whitespace-nowrap tabular-nums",
      cell: (d) => (d.status === "published" || d.view_count > 0 ? d.view_count : <span className="text-ink-3">—</span>),
    },
    {
      key: "expires",
      header: "Vence",
      align: "right",
      className: "text-[13px] whitespace-nowrap text-ink-2 tabular-nums",
      cell: (d) => (d.status === "published" && d.expires_at ? dayMonth(d.expires_at) : <span className="text-ink-3">—</span>),
    },
    {
      key: "created",
      header: "Creada",
      align: "right",
      className: "text-[13px] whitespace-nowrap text-ink-2 tabular-nums",
      cell: (d) => dayMonth(d.created_at),
    },
  ];

  const options = [
    { key: "all", label: "Todas", href: demoFilterHref(null), count: all.count ?? undefined },
    ...DEMO_FILTERS.map((f, i) => ({ key: f.key, label: f.label, href: demoFilterHref(f.key), count: byFilter[i].count ?? undefined, tone: f.tone })),
  ];

  return (
    <>
      <PageHeader
        title="Demos"
        subtitle={
          <p>
            {total.toLocaleString("es-AR")} en total
            {pendingDesign > 0 && filter !== "diseno" && (
              <>
                {" · "}
                <Link
                  href={demoFilterHref("diseno")}
                  className="font-semibold text-toldo underline underline-offset-3 max-md:inline-flex max-md:min-h-11 max-md:items-center"
                >
                  {pendingDesign === 1 ? "1 sin diseño" : `${pendingDesign} sin diseño`}
                </Link>
              </>
            )}
          </p>
        }
      />

      {total > 0 && <FilterBar label="Filtrar por estado" options={options} current={filter ?? "all"} className="mb-4" />}

      {deployParts.length > 0 && (
        <p role="status" className="mb-4 rounded-control border border-line bg-surface px-4 py-3 text-sm">
          <b className="font-semibold">El sitio de las demos no está al día: {deployParts.join(" y ")}.</b>{" "}
          <span className="text-ink-2">
            Corré <code className="font-mono">{DEPLOY_CMD}</code> para que los links anden.
          </span>
        </p>
      )}

      {partial && (
        <p role="alert" className="mb-4 rounded-control border border-danger-line bg-danger-bg px-4 py-3 text-sm font-semibold text-danger">
          No se pudieron leer los mensajes: el próximo paso de las demos publicadas puede no estar al día.
        </p>
      )}

      {list.error ? (
        <p role="alert" className="rounded-control border border-danger-line bg-danger-bg px-4 py-3 text-sm font-semibold text-danger">
          No se pudieron cargar las demos. Recargá la página.
        </p>
      ) : total === 0 ? (
        <EmptyState
          title="Todavía no hay demos"
          detail="Se crean desde el detalle de un prospecto y quedan pendientes de diseño: cada una se diseña desde cero para ese negocio."
        >
          <Link href="/leads" className={buttonVariants({ variant: "default" })}>
            Ir a Prospectos
          </Link>
        </EmptyState>
      ) : !rows.length ? (
        <EmptyState title="Ninguna demo en este estado" detail="Probá con otro filtro.">
          <Link href="/demos" className={buttonVariants({ variant: "outline" })}>
            Ver todas
          </Link>
        </EmptyState>
      ) : (
        <>
          <DataTable
            caption={`Demos${filter ? ` (${DEMO_FILTERS.find((f) => f.key === filter)?.label.toLowerCase()})` : ""}, ${rows.length} de ${shown}`}
            columns={columns}
            rows={rows}
            rowKey={(d) => d.id}
            rowHref={(d) => `/demos/${d.id}`}
            rowLabel={(d) => `Abrir la demo de ${d.leads?.business_name ?? "este negocio"}`}
            mobile={(d) => (
              <span className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
                <span aria-hidden className="row-span-2">
                  <Vidriera state={shopState(d)} src={demoThumb(d.custom_page, d.template)} className="w-[64px]" />
                </span>
                <span className="name-display truncate text-[17px] leading-tight">{d.leads?.business_name ?? "—"}</span>
                <StatusBadge kind="demo" status={d.status} className="justify-self-end" />
                <span className="col-span-2 flex min-w-0 items-center gap-2 text-[13px] text-ink-2">
                  <StepMeter step={d.action.step} className="shrink-0" />
                  <span className="truncate">{d.action.title}</span>
                </span>
              </span>
            )}
          />
          {shown > rows.length && (
            <p className="mt-3 text-[13px] text-ink-2">
              Se muestran las {rows.length} más nuevas de {shown.toLocaleString("es-AR")}. Usá los filtros para ver las demás.
            </p>
          )}
        </>
      )}
    </>
  );
}
