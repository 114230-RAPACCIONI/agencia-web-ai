import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, CalendarCheck, CalendarX } from "lucide-react";
import { customPageMeta } from "@/components/demo/custom/metas";
import { EmptyState } from "@/components/dashboard/empty-state";
import { NextAction } from "@/components/dashboard/next-action";
import { ScoreRamp } from "@/components/dashboard/score-ramp";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { SubmitButton } from "@/components/dashboard/submit-button";
import { Tabs } from "@/components/dashboard/tabs";
import { Thread } from "@/components/dashboard/thread";
import { Vidriera, type VidrieraState } from "@/components/dashboard/vidriera";
import { buttonVariants } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { CATEGORY_SUGGESTIONS, templateById } from "@/lib/demos/templates";
import { parseDemoContent } from "@/lib/demos/content";
import type { WebProfile } from "@/lib/leads/profile";
import { channelLabel } from "@/lib/leads/reply";
import { scoreParts, webSignalsFrom } from "@/lib/leads/score";
import { AUDIT_SIGNALS, type AuditCode } from "@/lib/leads/site-audit";
import { LEAD_STATUSES, statusLabel } from "@/lib/leads/status";
import { classifyWebsite } from "@/lib/leads/website";
import {
  actionTarget,
  conversationFact,
  eventLine,
  leadTabHref,
  parseLeadTab,
  pointsWidth,
  sourceLabel,
  termsByProject,
  type LeadTab,
} from "@/lib/ui/lead-detail";
import { contactLabel, webLabel } from "@/lib/ui/leads-list";
import { buttonVariantFor, leadNextAction } from "@/lib/ui/next-action";
import { statusText } from "@/lib/ui/status-tone";
import { demoThumb } from "@/lib/ui/thumbs";
import { dayMonth, leadMeta, when } from "@/lib/ui/today";
import { cn } from "@/lib/utils";
import { createDemo } from "../../demos/actions";
import { analyzeWebsite, auditWebsite, registerReply, setMeeting, suppressLead, updateLead, updateLeadStatus } from "./actions";
import { InlineField, type EditableLead } from "./inline-field";
import { createProject, decideTermsApproval, requestTermsApproval, setProjectStatus } from "./project-actions";
import { ProjectForm } from "./project-form";
import { ReplyForm, SuppressForm } from "./reply-forms";
import { StatusForm } from "./status-form";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CLOSED_DEMO = new Set(["expired", "revoked"]);

/** Componente de servidor: se arma una vez por pedido, así que "ahora" es la hora del pedido. */
const requestTime = () => Date.now();

function signalText<T>(s: { value: T | null; confidence: string } | undefined, fmt: (v: T) => string) {
  if (!s || s.value == null || s.confidence === "invalid") return "sin dato";
  return s.confidence === "verified" ? fmt(s.value) : `${fmt(s.value)} (estimado)`;
}

const yesNo = (v: boolean) => (v ? "sí" : "no");

type DemoRow = { id: string; status: string; created_at: string; custom_page: string | null; template: string | null; design_spec: unknown; content: unknown; expires_at: string | null };

function demoLabel(d: DemoRow): string {
  const meta = customPageMeta(d.custom_page);
  if (meta) {
    const motif = meta.signature.motif.split(":")[0].trim();
    return motif.charAt(0).toUpperCase() + motif.slice(1);
  }
  if (d.custom_page) return `${d.custom_page} (no registrada)`;
  if (d.template) return templateById(d.template)?.label ?? d.template;
  if (d.design_spec) return "Generada";
  return "Sin diseño";
}

function shopOf(d: DemoRow | undefined): VidrieraState {
  if (!d) return "vacia";
  if (d.status === "published") return "publicada";
  if (CLOSED_DEMO.has(d.status)) return "cerrada";
  return d.custom_page || d.template || d.design_spec ? "borrador" : "vacia";
}

const money = (amount: number | null, currency: string | null) =>
  amount == null ? "sin precio" : `${currency ?? ""} ${Number(amount).toLocaleString("es-AR")}`.trim();

function Block({ id, title, aside, children, className }: { id: string; title: string; aside?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={cn("panel min-w-0 px-5 pt-4 pb-4.5", className)}>
      <div className="mb-2.5 flex flex-wrap items-baseline gap-x-2.5">
        <h2 id={id} className="text-[15px] font-bold">
          {title}
        </h2>
        {aside && <span className="text-[13px] text-ink-2">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

function Fact({ label, children, note }: { label: string; children: React.ReactNode; note?: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-ink-2">{label}</dt>
      <dd className="m-0 mt-0.5 text-sm font-semibold wrap-anywhere">{children}</dd>
      {note && <dd className="m-0 text-xs text-ink-2">{note}</dd>}
    </div>
  );
}

export default async function LeadPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const tab: LeadTab = parseLeadTab((await searchParams).tab);
  const { supabase } = await requireAdmin();
  const now = requestTime();

  const [leadRes, demosRes, convsRes, projectsRes, termsRes, researchRes, auditRes] = await Promise.all([
    supabase.from("leads").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("demos")
      .select("id,status,created_at,custom_page,template,design_spec,content,expires_at")
      .eq("lead_id", id)
      .order("created_at", { ascending: false }),
    supabase.from("conversations").select("channel,messages(id,direction,status,body,sent_at,created_at,confirmed_at)").eq("lead_id", id),
    supabase.from("projects").select("id,name,status,price_amount,currency,notes,created_at").eq("lead_id", id).order("created_at", { ascending: false }),
    supabase
      .from("approvals")
      .select("project_id,status,consumed_at,expires_at")
      .eq("lead_id", id)
      .eq("kind", "accept_terms")
      .order("requested_at", { ascending: false }),
    supabase.from("lead_research").select("data,created_at").eq("lead_id", id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    // Última revisión «web vieja»: las filas de una misma revisión comparten observed_at.
    supabase
      .from("observations")
      .select("signal_code,value_num,value_text,observed_at")
      .eq("lead_id", id)
      .in("signal_code", ["old_site_score", "old_site_signal"])
      .order("observed_at", { ascending: false })
      .limit(30),
  ]);

  if (leadRes.error)
    return (
      <>
        <Link href="/leads" className="mb-3 inline-flex min-h-8 items-center gap-1 text-[13px] text-ink-2 hover:text-ink hover:underline max-md:min-h-11">
          <ChevronLeft className="size-4" aria-hidden />
          Prospectos
        </Link>
        <p role="alert" className="rounded-control border border-danger-line bg-danger-bg px-4 py-3 text-sm font-semibold text-danger">
          No se pudo cargar el prospecto. Recargá la página.
        </p>
      </>
    );
  const lead = leadRes.data;
  if (!lead) notFound();

  const demos: DemoRow[] = demosRes.data ?? [];
  const projects = projectsRes.data ?? [];
  const allMessages = (convsRes.data ?? []).flatMap((c) => c.messages.map((m) => ({ ...m, channel: c.channel })));
  const thread = allMessages
    .filter((m) => m.status === "sent" || m.status === "received")
    .sort((a, b) => (a.sent_at ?? a.created_at).localeCompare(b.sent_at ?? b.created_at));
  const last = thread.at(-1);
  const terms = termsByProject(termsRes.data ?? [], now);
  const projectsWithTerms = projects.map((p) => ({ ...p, terms: terms.get(p.id) ?? "none" }));

  const events = await supabase
    .from("audit_events")
    .select("action,metadata,created_at")
    .in("entity_id", [id, ...demos.map((d) => d.id), ...projects.map((p) => p.id), ...allMessages.map((m) => m.id)].slice(0, 200))
    .order("created_at", { ascending: false })
    .limit(30);
  const failed = [demosRes, convsRes, projectsRes, termsRes, researchRes, auditRes, events].some((r) => r.error);

  const action = leadNextAction({
    status: lead.status,
    name: lead.business_name,
    hasContact: !!(lead.phone || lead.email),
    demos: demos.map((d) => ({
      status: d.status,
      hasDesign: !!(d.custom_page || d.template || d.design_spec),
      reviewed: parseDemoContent(d.content).reviewed,
    })),
    lastMessage: last ? (last.direction === "inbound" ? "inbound" : "outbound") : null,
    projects: projectsWithTerms.map((p) => ({ status: p.status, terms: p.terms })),
  });
  const target = actionTarget(action, { leadId: id, demoIds: demos.map((d) => d.id), projects: projectsWithTerms });
  const termsProject = target.type === "terms" ? projectsWithTerms.find((p) => p.id === target.projectId) : undefined;

  const focusDemo = (action.demoIndex != null ? demos[action.demoIndex] : undefined) ?? demos.find((d) => !CLOSED_DEMO.has(d.status)) ?? demos[0];
  const shop = shopOf(focusDemo);
  const thumb = demoThumb(focusDemo?.custom_page, focusDemo?.template);

  const research = researchRes.data;
  const profile = research?.data as WebProfile | undefined;
  const web = webSignalsFrom(profile);
  const presence = lead.website_url ? classifyWebsite(lead.website_url) : null;
  const webInfo = webLabel(lead.website_url, lead.has_website);
  const siteShort = lead.website_url?.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "") ?? null;

  const auditRows = auditRes.data ?? [];
  const lastAuditAt = auditRows[0]?.observed_at ?? null;
  const lastAudit = auditRows.filter((r) => r.observed_at === lastAuditAt);
  const oldSiteScore = lastAudit.find((r) => r.signal_code === "old_site_score")?.value_num ?? null;
  const auditSignals = lastAudit
    .filter((r) => r.signal_code === "old_site_signal" && r.value_text)
    .map((r) => {
      const [code, ...rest] = r.value_text!.split(": ");
      const known = code in AUDIT_SIGNALS ? AUDIT_SIGNALS[code as AuditCode] : null;
      return { label: known?.label ?? code, points: known?.points ?? null, evidence: rest.join(": ") };
    });

  const attribution = (() => {
    const r = lead.source_record as { provider?: unknown; release?: unknown; sources?: { dataset?: unknown; license?: unknown }[] } | null;
    if (!r || r.provider !== "overture" || !Array.isArray(r.sources)) return null;
    const parts = r.sources
      .filter((s) => typeof s?.dataset === "string")
      .map((s) => `${String(s.dataset)}${typeof s.license === "string" ? ` (${s.license})` : ""}`);
    return `Overture Maps ${typeof r.release === "string" ? r.release : ""}: ${[...new Set(parts)].join(", ")}`;
  })();

  const parts = scoreParts({ ...lead, web, old_site_score: oldSiteScore });
  const recorrido = [
    ...(events.data ?? []).flatMap((e) => {
      const line = eventLine(e.action, e.metadata);
      return line ? [{ key: `${e.action}:${e.created_at}`, at: e.created_at, line }] : [];
    }),
  ].slice(0, 8);

  const editable: EditableLead = {
    business_name: lead.business_name,
    category: lead.category,
    city: lead.city,
    region: lead.region,
    address: lead.address,
    phone: lead.phone,
    email: lead.email,
    website_url: lead.website_url,
  };
  const save = updateLead.bind(null, lead.id);
  const closed = lead.status === "discarded" || lead.status === "lost";
  const firstContact = lead.phone ?? lead.email;
  const lastMsg = last ? { direction: last.direction === "inbound" ? ("inbound" as const) : ("outbound" as const), whenText: when(last.sent_at ?? last.created_at, now) } : null;

  const tabs = [
    { key: "resumen", label: "Resumen", href: leadTabHref(id, "resumen") },
    { key: "conversacion", label: "Conversación", href: leadTabHref(id, "conversacion"), count: thread.length || undefined },
    { key: "propuesta", label: "Propuesta", href: leadTabHref(id, "propuesta"), count: projects.length || undefined },
  ];

  const primary =
    target.type === "link" ? (
      <Link href={target.href} className={buttonVariants({ variant: buttonVariantFor(action.emphasis) })}>
        {target.label}
      </Link>
    ) : target.type === "create_demo" ? (
      <form action={createDemo.bind(null, lead.id)}>
        <SubmitButton pendingText="Creando…">{target.label}</SubmitButton>
      </form>
    ) : target.type === "terms" ? (
      <>
        <form action={decideTermsApproval.bind(null, lead.id, target.projectId, true)}>
          <SubmitButton variant="firma" pendingText="Aprobando…">
            Aprobar condiciones
          </SubmitButton>
        </form>
        <form action={decideTermsApproval.bind(null, lead.id, target.projectId, false)}>
          <SubmitButton variant="ghost" pendingText="Rechazando…">
            Rechazar
          </SubmitButton>
        </form>
      </>
    ) : null;

  return (
    <>
      <Link href="/leads" className="mb-3 inline-flex min-h-8 items-center gap-1 text-[13px] text-ink-2 hover:text-ink hover:underline max-md:min-h-11">
        <ChevronLeft className="size-4" aria-hidden />
        Prospectos
      </Link>

      {failed && (
        <p role="alert" className="mb-4 rounded-control border border-danger-line bg-danger-bg px-4 py-3 text-sm font-semibold text-danger">
          No se pudo cargar parte del prospecto. Lo que ves puede estar incompleto: recargá la página.
        </p>
      )}

      <section aria-labelledby="lead-name" className="grid grid-cols-1 items-start gap-5 md:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_minmax(340px,380px)]">
        <div className="min-w-0 md:col-start-2 md:row-start-1">
          <h1 id="lead-name" className="name-display text-[40px] tracking-[-0.005em] max-md:text-[34px]">
            {lead.business_name}
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px] text-ink-2">
            <span>{[leadMeta(lead.category, lead.city), lead.region].filter(Boolean).join(", ") || "Sin rubro ni ciudad"}</span>
            <StatusBadge kind="lead" status={lead.status} />
          </p>
          <dl className="m-0 mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-3.5 sm:grid-cols-3">
            <Fact label="Score" note={lead.score == null ? "Sin calcular" : "de 100"}>
              <ScoreRamp score={lead.score} />
            </Fact>
            <Fact label="Web" note={presence === "own" ? siteShort : webInfo.own === false && lead.website_url ? "Cuenta como sin web" : undefined}>
              {webInfo.text}
            </Fact>
            <Fact label="Contacto" note={firstContact ? contactLabel(lead.phone, lead.email) : undefined}>
              {firstContact ?? <span className="font-normal text-ink-3">Sin contacto</span>}
            </Fact>
            <Fact label="Demo" note={focusDemo ? `${demoLabel(focusDemo)} · ${dayMonth(focusDemo.created_at)}` : undefined}>
              {focusDemo ? statusText("demo", focusDemo.status) : <span className="font-normal text-ink-3">Sin demo</span>}
            </Fact>
            <Fact label="Conversación" note={last ? channelLabel(last.channel) : "Sin mensajes"}>
              {conversationFact(lastMsg)}
            </Fact>
            <Fact label="Encontrado" note={sourceLabel(lead.source)}>
              {dayMonth(lead.created_at)}
            </Fact>
          </dl>
        </div>

        <NextAction
          title={action.title}
          detail={action.detail}
          emphasis={action.emphasis}
          facts={termsProject ? [["Proyecto", termsProject.name], ["Precio", money(termsProject.price_amount, termsProject.currency)]] : undefined}
          className="md:col-span-2 xl:col-span-1 xl:col-start-3 xl:row-start-1"
        >
          {primary}
        </NextAction>

        <div className={cn("md:col-start-1 md:row-start-1", !thumb && shop === "vacia" && "max-md:hidden")}>
          {focusDemo ? (
            <Link href={`/demos/${focusDemo.id}`} aria-label={`Abrir la demo de ${lead.business_name}`} className="block rounded-frame">
              <Vidriera
                size="grande"
                state={shop}
                src={thumb}
                name={lead.business_name}
                vinilo={shop === "publicada" && focusDemo.expires_at ? `Publicada · vence ${dayMonth(focusDemo.expires_at)}` : undefined}
              />
            </Link>
          ) : (
            <Vidriera size="grande" state="vacia" name={lead.business_name} vinilo="Sin demo" empty="Todavía no tiene demo" />
          )}
        </div>
      </section>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_minmax(340px,380px)]">
        <div className="min-w-0">
          <Tabs label="Secciones del prospecto" items={tabs} current={tab} scroll={false} />

          {tab === "resumen" && (
            <div className="grid gap-4">
              <div className="grid items-start gap-4 md:grid-cols-2">
                <Block id="score-h" title={`Por qué tiene ${lead.score ?? "—"}`} aside="de 100">
                  <ul className="m-0 grid list-none p-0 text-sm">
                    {parts.map((p) => (
                      <li
                        key={p.label}
                        className={cn("grid min-h-9 grid-cols-[40px_minmax(0,1fr)_88px] items-center gap-3 border-line not-first:border-t", !p.earned && "text-ink-2")}
                      >
                        <b className={cn("text-right tabular-nums", !p.earned && "font-normal")}>{p.earned ? `+${p.points}` : "0"}</b>
                        <span className="min-w-0">{p.label}</span>
                        <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-track">
                          <i
                            className="block h-full rounded-full bg-toldo"
                            style={{ width: `${p.earned ? pointsWidth(p.points, parts.filter((x) => x.earned).map((x) => x.points)) : 0}%` }}
                          />
                        </span>
                      </li>
                    ))}
                    <li className="grid min-h-9 grid-cols-[40px_minmax(0,1fr)_88px] items-center gap-3 border-t-[1.5px] border-ink font-bold">
                      <span className="text-right tabular-nums">{lead.score ?? "—"}</span>
                      <span>Score</span>
                    </li>
                  </ul>
                </Block>

                <Block id="rec-h" title="Recorrido">
                  <ol className="m-0 grid list-none gap-2.5 p-0 text-sm">
                    {recorrido.map((r) => (
                      <li key={r.key} className="grid grid-cols-[76px_minmax(0,1fr)] gap-3">
                        <time dateTime={r.at} className="text-right text-[13px] text-ink-2 tabular-nums">
                          {when(r.at, now)}
                        </time>
                        <p>{r.line}</p>
                      </li>
                    ))}
                    <li className="grid grid-cols-[76px_minmax(0,1fr)] gap-3">
                      <time dateTime={lead.created_at} className="text-right text-[13px] text-ink-2 tabular-nums">
                        {when(lead.created_at, now)}
                      </time>
                      <p>
                        Entró como prospecto
                        <small className="block text-xs text-ink-2">{sourceLabel(lead.source)}</small>
                      </p>
                    </li>
                  </ol>
                </Block>
              </div>

              <Block id="web-h" title="Web actual" aside={presence === "own" ? siteShort : undefined}>
                {presence !== "own" ? (
                  <p className="text-sm text-ink-2">
                    {lead.website_url
                      ? `Solo tiene ${siteShort}: cuenta como sin página, no hay web para analizar.`
                      : "No tiene web cargada. Si encontrás una, agregala en Contacto."}
                  </p>
                ) : (
                  <div className="grid gap-5 md:grid-cols-2">
                    <div className="grid content-start gap-3">
                      <h3 className="text-[13px] font-semibold text-ink-2">Análisis</h3>
                      {profile?.error ? (
                        <p className="text-sm text-ink-2">No se pudo analizar ({String(profile.error)}).</p>
                      ) : profile ? (
                        <dl className="m-0 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 text-sm">
                          {(
                            [
                              ["HTTPS", signalText(profile.https, yesNo)],
                              ["Adaptada a celular", signalText(profile.responsive, yesNo)],
                              ["Respuesta", signalText(profile.response_ms, (v) => `${v} ms`)],
                              ["Última actualización visible", signalText(profile.stale_year, (v) => String(v))],
                              ["Actualización del sitemap", signalText(profile.sitemap_lastmod, (v) => String(v))],
                              ...(profile.signals
                                ? ([
                                    ["Schema SEO", signalText(profile.signals.schema_markup, yesNo)],
                                    ["Google Ads o Analytics", signalText(profile.signals.google_ads, yesNo)],
                                    ["Píxel de Meta", signalText(profile.signals.meta_pixel, yesNo)],
                                    ["Agencia actual", profile.signals.incumbent_agency.value?.name ?? "sin dato"],
                                    ["Email en la web", signalText(profile.signals.contact_email, (v) => v)],
                                  ] as [string, string][])
                                : []),
                              ["Bloquea rastreadores de IA", signalText(profile.ai_crawlers_blocked, yesNo)],
                            ] as [string, string][]
                          ).map(([k, v]) => (
                            <div key={k} className="contents">
                              <dt className="text-ink-2">{k}</dt>
                              <dd className={cn("m-0 text-right wrap-anywhere", v === "sin dato" && "text-ink-3")}>{v}</dd>
                            </div>
                          ))}
                        </dl>
                      ) : (
                        <p className="text-sm text-ink-2">Todavía no se analizó.</p>
                      )}
                      {research && <p className="text-xs text-ink-2">Analizada {when(research.created_at, now)}. «Estimado» no suma al score.</p>}
                      <form action={analyzeWebsite.bind(null, lead.id)}>
                        <SubmitButton variant="outline" pendingText="Analizando…">
                          {profile ? "Analizar de nuevo" : "Analizar web"}
                        </SubmitButton>
                      </form>
                    </div>
                    <div className="grid content-start gap-3">
                      <h3 className="text-[13px] font-semibold text-ink-2">
                        ¿Web vieja? {oldSiteScore == null ? "" : <span className="text-ink tabular-nums">{oldSiteScore}/100</span>}
                      </h3>
                      {lastAuditAt ? (
                        auditSignals.length ? (
                          <ul className="m-0 grid list-none gap-1.5 p-0 text-sm">
                            {auditSignals.map((s, i) => (
                              <li key={i} className="grid grid-cols-[32px_minmax(0,1fr)] gap-2">
                                <b className="text-right tabular-nums">{s.points != null ? `+${s.points}` : ""}</b>
                                <span className="min-w-0 wrap-anywhere">
                                  {s.label}
                                  {s.evidence && <small className="block text-xs text-ink-2">{s.evidence}</small>}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-sm text-ink-2">Sin señales de web vieja: no es el caso «rescatar».</p>
                        )
                      ) : (
                        <p className="text-sm text-ink-2">Todavía no se revisó.</p>
                      )}
                      {lastAuditAt && <p className="text-xs text-ink-2">Revisada {when(lastAuditAt, now)}. Desde 50/100 suma al score, sin pasar a un prospecto sin web.</p>}
                      <form action={auditWebsite.bind(null, lead.id)}>
                        <SubmitButton variant="outline" pendingText="Revisando…">
                          {lastAuditAt ? "Revisar de nuevo" : "Revisar web"}
                        </SubmitButton>
                      </form>
                    </div>
                  </div>
                )}
              </Block>

              {lead.notes && (
                <Block id="notas-h" title="Notas">
                  <p className="text-sm whitespace-pre-wrap">{lead.notes}</p>
                </Block>
              )}
            </div>
          )}

          {tab === "conversacion" && (
            <div className="grid gap-4">
              {thread.length ? (
                <section aria-label="Mensajes" className="panel px-5 py-4.5">
                  <Thread
                    them={lead.business_name}
                    messages={thread.map((m) => ({
                      id: m.id,
                      direction: m.direction === "inbound" ? "inbound" : "outbound",
                      body: m.body,
                      when: when(m.sent_at ?? m.created_at, now),
                      channel: channelLabel(m.channel),
                      unconfirmed: m.direction === "outbound" && !m.confirmed_at,
                    }))}
                  />
                </section>
              ) : (
                <EmptyState
                  title="Todavía no hay mensajes"
                  detail="El primer mensaje se redacta y se firma desde la demo publicada. Si te escribió por otro lado, registralo abajo."
                />
              )}
              <section id="responder" aria-labelledby="responder-h" className="panel scroll-mt-20 px-5 pt-4 pb-5">
                <h2 id="responder-h" className="text-[15px] font-bold">
                  Registrar una respuesta
                </h2>
                <p className="mt-0.5 mb-3 text-[13px] text-ink-2">Lo que te contestó por WhatsApp o por mail. Queda en el hilo y el prospecto pasa a «Respondió».</p>
                <ReplyForm action={registerReply.bind(null, lead.id)} />
              </section>
            </div>
          )}

          {tab === "propuesta" && (
            <div className="grid gap-4">
              {projectsWithTerms.map((p) => (
                <section key={p.id} aria-labelledby={`p-${p.id}`} className="panel grid gap-3 px-5 pt-4 pb-4.5">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 id={`p-${p.id}`} className="text-[15px] font-bold">
                      {p.name}
                    </h2>
                    <StatusBadge kind="project" status={p.status} />
                    <p className="ml-auto text-[15px] font-bold tabular-nums">{money(p.price_amount, p.currency)}</p>
                  </div>
                  {p.notes && <p className="max-w-[72ch] text-sm whitespace-pre-wrap text-ink-2">{p.notes}</p>}
                  {p.status === "proposal" && (
                    <div className="flex flex-wrap items-center gap-2 rounded-control bg-sunk px-3 py-2.5 text-sm">
                      {p.terms === "approved" ? (
                        <p>Condiciones aprobadas: ya podés pasarlo a «En curso».</p>
                      ) : p.terms === "pending" ? (
                        <>
                          <p className="mr-auto">El cliente aceptó. Las condiciones esperan tu firma.</p>
                          {termsProject?.id !== p.id && (
                            <>
                              <form action={decideTermsApproval.bind(null, lead.id, p.id, true)}>
                                <SubmitButton variant="outline" size="sm" pendingText="Aprobando…">
                                  Aprobar condiciones
                                </SubmitButton>
                              </form>
                              <form action={decideTermsApproval.bind(null, lead.id, p.id, false)}>
                                <SubmitButton variant="ghost" size="sm" pendingText="Rechazando…">
                                  Rechazar
                                </SubmitButton>
                              </form>
                            </>
                          )}
                        </>
                      ) : (
                        <>
                          <p className="mr-auto">Cuando el cliente la acepte, pedí la aprobación de las condiciones.</p>
                          <form action={requestTermsApproval.bind(null, lead.id, p.id)}>
                            <SubmitButton variant="outline" size="sm" pendingText="Pidiendo…">
                              Pedir aprobación de condiciones
                            </SubmitButton>
                          </form>
                        </>
                      )}
                    </div>
                  )}
                  <StatusForm action={setProjectStatus.bind(null, lead.id, p.id)} name={p.name} status={p.status} />
                </section>
              ))}

              {projects.length ? (
                <details id="nueva-propuesta" className="panel group scroll-mt-20 px-5 py-3">
                  <summary className="flex min-h-9 cursor-pointer items-center text-[15px] font-bold max-md:min-h-11">Cargar otra propuesta</summary>
                  <div className="pt-3 pb-2">
                    <ProjectForm action={createProject.bind(null, lead.id)} />
                  </div>
                </details>
              ) : (
                <section id="nueva-propuesta" aria-labelledby="np-h" className="panel scroll-mt-20 px-5 pt-4 pb-5">
                  <h2 id="np-h" className="text-[15px] font-bold">
                    Cargar la propuesta
                  </h2>
                  <p className="mt-0.5 mb-3 text-[13px] text-ink-2">Todavía no hay propuesta. Al cargarla, el prospecto pasa a «Negociando».</p>
                  <ProjectForm action={createProject.bind(null, lead.id)} />
                </section>
              )}
              <p className="max-w-[80ch] text-xs text-ink-2">
                La propuesta se manda fuera de la app. Cuando el cliente acepta, aprobá las condiciones y pasá el proyecto a «En curso»: el prospecto queda Ganado. Sin esa aprobación la base no deja avanzar.
              </p>
            </div>
          )}
        </div>

        <aside aria-label="Datos del prospecto" className="grid min-w-0 grid-cols-1 gap-4">
          <section id="contacto" aria-labelledby="cont-h" className="panel scroll-mt-20 px-5 pt-4 pb-3">
            <h2 id="cont-h" className="mb-1 text-[15px] font-bold">
              Contacto
            </h2>
            <dl className="m-0">
              <InlineField action={save} lead={editable} field="phone" label="Teléfono" missing="Sin teléfono" type="tel" note="También WhatsApp" />
              <InlineField action={save} lead={editable} field="email" label="Email" missing="Sin email" type="email" />
              <InlineField action={save} lead={editable} field="address" label="Dirección" missing="Sin dirección" />
              <InlineField
                action={save}
                lead={editable}
                field="website_url"
                label="Web"
                missing="Sin web"
                display={siteShort ?? undefined}
                note={presence && presence !== "own" ? "Solo redes: cuenta como sin web" : undefined}
              />
            </dl>
            <h3 className="mt-3 mb-1 text-[13px] font-semibold text-ink-2">Negocio</h3>
            <dl className="m-0">
              <InlineField action={save} lead={editable} field="business_name" label="Nombre" missing="Sin nombre" />
              <InlineField action={save} lead={editable} field="category" label="Rubro" missing="Sin rubro" list="rubros" />
              <InlineField action={save} lead={editable} field="city" label="Ciudad" missing="Sin ciudad" />
              <InlineField action={save} lead={editable} field="region" label="Provincia" missing="Sin provincia" />
            </dl>
            <datalist id="rubros">
              {CATEGORY_SUGGESTIONS.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </section>

          <section aria-labelledby="est-h" className="panel px-5 pt-4 pb-4.5">
            <h2 id="est-h" className="mb-2.5 text-[15px] font-bold">
              Estado y reunión
            </h2>
            <form action={updateLeadStatus.bind(null, lead.id)} className="flex gap-2">
              <select key={lead.status} name="status" defaultValue={lead.status} aria-label="Estado del prospecto" className="field min-w-0 flex-1">
                {LEAD_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {statusLabel(s)}
                  </option>
                ))}
              </select>
              <SubmitButton variant="outline" pendingText="Guardando…">
                Guardar
              </SubmitButton>
            </form>
            <form action={setMeeting.bind(null, lead.id, !lead.meeting_at)} className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <p className={cn("text-sm", !lead.meeting_at && "text-ink-2")}>
                {lead.meeting_at ? `Reunión registrada el ${dayMonth(lead.meeting_at)}` : "Sin reunión registrada"}
              </p>
              <SubmitButton variant="ghost" size="sm" pendingText="Guardando…">
                {lead.meeting_at ? <CalendarX aria-hidden /> : <CalendarCheck aria-hidden />}
                {lead.meeting_at ? "Quitar reunión" : "Registrar reunión"}
              </SubmitButton>
            </form>
          </section>

          <section aria-labelledby="dem-h" className="panel px-5 pt-4 pb-4.5">
            <div className="mb-2 flex items-baseline gap-2.5">
              <h2 id="dem-h" className="text-[15px] font-bold">
                Demos
              </h2>
              <span className="text-[13px] text-ink-2">{demos.length}</span>
            </div>
            {demos.length ? (
              <ul className="m-0 list-none p-0">
                {demos.map((d) => (
                  <li key={d.id} className="border-line not-first:border-t">
                    <Link href={`/demos/${d.id}`} className="-mx-2 flex min-h-14 items-center gap-3 rounded-control px-2 py-1.5 hover:bg-sunk">
                      <span aria-hidden className="contents">
                        <Vidriera state={shopOf(d)} src={demoThumb(d.custom_page, d.template)} className="w-[72px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{demoLabel(d)}</span>
                        <small className="block text-xs text-ink-2">{d.template ? "Plantilla" : d.design_spec && !d.custom_page ? "Generada" : "A medida"} · {dayMonth(d.created_at)}</small>
                      </span>
                      <StatusBadge kind="demo" status={d.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-2">Todavía no tiene demo.</p>
            )}
            {target.type !== "create_demo" && !closed && (
              <form action={createDemo.bind(null, lead.id)} className="mt-2">
                <SubmitButton variant="ghost" size="sm" pendingText="Creando…">
                  {demos.length ? "Crear otra demo" : "Crear demo a medida"}
                </SubmitButton>
              </form>
            )}
          </section>

          <p className="px-1 text-xs text-ink-2">
            {attribution ?? `Origen: ${sourceLabel(lead.source)}${lead.source === "osm" ? " (ODbL)" : ""}`}
            {lead.country_code && ` · País: ${lead.country_code}`}
          </p>
        </aside>
      </div>

      <section aria-labelledby="baja-h" className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-frame border border-danger-line bg-surface px-5 py-4.5">
        <div className="min-w-0 flex-1 basis-80">
          <h2 id="baja-h" className="text-[15px] font-bold">
            Dar de baja
          </h2>
          <p className="mt-0.5 max-w-[70ch] text-[13px] text-ink-2">
            Si pidió que no le escribamos más: guarda su teléfono y email en la lista de bajas y descarta el prospecto.
          </p>
        </div>
        <SuppressForm action={suppressLead.bind(null, lead.id)} />
      </section>
    </>
  );
}
