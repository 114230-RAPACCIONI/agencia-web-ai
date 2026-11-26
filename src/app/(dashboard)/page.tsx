import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { ScoreRamp } from "@/components/dashboard/score-ramp";
import { SendCeiling } from "@/components/dashboard/send-ceiling";
import { StackedBar } from "@/components/dashboard/stacked-bar";
import { buttonVariants } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { LEAD_STATUSES, statusLabel } from "@/lib/leads/status";
import { unansweredLeads } from "@/lib/ui/nav";
import { statusTone } from "@/lib/ui/status-tone";
import { demoThumb } from "@/lib/ui/thumbs";
import {
  dayMonth,
  decisionsLine,
  groupQueue,
  leadMeta,
  longDate,
  messageWhat,
  parseSelection,
  sendCeiling,
  startOfToday,
  when,
  type Selection,
} from "@/lib/ui/today";
import { buildQueue, decisionCount, firstDeadlineLine, type QueueReply } from "@/lib/ui/today-queue";
import { Atril, AtrilSkeleton } from "./_hoy/atril";
import { GROUP_LIMIT, Queue, type DoneRow } from "./_hoy/queue";
import { QueueKeys } from "./_hoy/queue-keys";

const LEAD_REF = "business_name,category,city";
const DONE_ACTIONS = ["demo.published", "message.sent_manual", "project.terms_approved"];

/** Componente de servidor: se arma una vez por pedido, así que "ahora" es la hora del pedido. */
const requestTime = () => Date.now();

export default async function HoyPage({ searchParams }: { searchParams: Promise<{ sel?: string }> }) {
  const { supabase } = await requireAdmin();
  const { sel: rawSel } = await searchParams;
  const now = requestTime();
  const today = startOfToday(now);
  const head = { count: "exact", head: true } as const;

  const [demos, approvals, messages, threads, settings, lastRun, sentToday, fresh, events, unconfirmed, ...byStatus] = await Promise.all([
    supabase
      .from("demos")
      .select(`id,status,lead_id,custom_page,template,design_spec,content,created_at,updated_at,leads(${LEAD_REF})`)
      .in("status", ["draft", "pending_approval", "approved"])
      .order("created_at")
      .limit(300),
    supabase
      .from("approvals")
      .select("kind,status,demo_id,message_id,project_id,lead_id,expires_at,requested_at,decided_at")
      .is("consumed_at", null)
      .in("status", ["pending", "approved"])
      .limit(500),
    supabase
      .from("messages")
      .select(`id,body,followup_number,created_at,conversations(channel,lead_id,leads(${LEAD_REF}))`)
      .eq("direction", "outbound")
      .eq("status", "pending_approval")
      .order("created_at")
      .limit(200),
    supabase
      .from("messages")
      .select(`direction,status,body,created_at,sent_at,handled_at,conversations(channel,lead_id,leads(${LEAD_REF}))`)
      .in("status", ["sent", "received"])
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase.from("app_settings").select("outreach_paused,automation_paused").maybeSingle(),
    supabase.from("automation_runs").select("status,started_at,prepared").order("started_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("messages").select("id", head).eq("direction", "outbound").eq("status", "sent").gte("sent_at", today),
    supabase
      .from("leads")
      .select(`id,${LEAD_REF},score,has_website,website_url`, { count: "exact" })
      .eq("status", "new")
      .order("score", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(4),
    supabase.from("audit_events").select("action,entity_id,metadata,created_at").in("action", DONE_ACTIONS).gte("created_at", today).order("created_at", { ascending: false }).limit(20),
    supabase
      .from("messages")
      .select(`id,body,followup_number,created_at,sent_at,conversations(channel,lead_id,leads(${LEAD_REF}))`)
      .eq("direction", "outbound")
      .eq("status", "sent")
      .is("confirmed_at", null)
      .order("sent_at")
      .limit(200),
    ...LEAD_STATUSES.map((s) => supabase.from("leads").select("id", head).eq("status", s)),
  ]);

  // Respuestas: el último mensaje del hilo es de ellos.
  const threadRows = (threads.data ?? []).map((m) => ({ ...m, lead_id: m.conversations?.lead_id }));
  const waiting = unansweredLeads(threadRows);
  const replies: QueueReply[] = [];
  for (const m of threadRows) {
    if (!m.lead_id || !waiting.has(m.lead_id) || m.direction !== "inbound" || replies.some((r) => r.leadId === m.lead_id)) continue;
    replies.push({ leadId: m.lead_id, channel: m.conversations?.channel ?? "", body: m.body, at: m.sent_at ?? m.created_at, lead: m.conversations?.leads ?? null });
  }

  const liveApprovals = approvals.data ?? [];
  const termsIds = liveApprovals.filter((a) => a.kind === "accept_terms" && a.status === "pending" && a.project_id).map((a) => a.project_id!);
  const leadIds = [
    ...new Set([
      ...(messages.data ?? []).map((m) => m.conversations?.lead_id),
      ...(unconfirmed.data ?? []).map((m) => m.conversations?.lead_id),
      ...replies.map((r) => r.leadId),
      ...liveApprovals.filter((a) => a.kind === "accept_terms").map((a) => a.lead_id),
    ]),
  ].filter((v): v is string => !!v);
  const doneEvents = (events.data ?? []).filter((e, i, all) => all.findIndex((x) => x.action === e.action && x.entity_id === e.entity_id) === i).slice(0, 5);
  const idsOf = (action: string) => doneEvents.flatMap((e) => (e.action === action && e.entity_id ? [e.entity_id] : []));

  const [published, projects, doneDemos, doneMsgs, doneProjects] = await Promise.all([
    leadIds.length ? supabase.from("demos").select("id,lead_id,custom_page,template").eq("status", "published").in("lead_id", leadIds) : null,
    termsIds.length ? supabase.from("projects").select(`id,name,price_amount,currency,lead_id,leads(${LEAD_REF})`).in("id", termsIds) : null,
    idsOf("demo.published").length ? supabase.from("demos").select(`id,custom_page,template,leads(${LEAD_REF})`).in("id", idsOf("demo.published")) : null,
    idsOf("message.sent_manual").length
      ? supabase.from("messages").select(`id,status,followup_number,conversations(channel,leads(${LEAD_REF}))`).in("id", idsOf("message.sent_manual"))
      : null,
    idsOf("project.terms_approved").length ? supabase.from("projects").select(`id,name,leads(${LEAD_REF})`).in("id", idsOf("project.terms_approved")) : null,
  ]);

  const failed = [demos, approvals, messages, threads, settings, fresh, published, projects, unconfirmed].some((r) => r?.error);

  const paused = !!settings.data?.outreach_paused;
  const built = buildQueue(
    {
      demos: demos.data ?? [],
      approvals: liveApprovals,
      messages: messages.data ?? [],
      published: published?.data ?? [],
      replies,
      projects: projects?.data ?? [],
      unconfirmed: unconfirmed.data ?? [],
    },
    now,
  );
  // Con los envíos pausados, un mensaje firmado no se puede mandar: la fila no lo promete.
  const items = paused ? built.map((i) => (i.kind === "msg_mandar" ? { ...i, verb: "Ver", tag: { tone: "cerrado" as const, text: "Envío pausado" } } : i)) : built;
  const groups = groupQueue(items, GROUP_LIMIT);
  // En el orden en que se ven: "Para preparar" va al final, después de lo resuelto.
  const shown = [...groups.filter((g) => g.id !== "preparar"), ...groups.filter((g) => g.id === "preparar")].flatMap((g) => g.items);
  const sel: Selection | null = parseSelection(rawSel) ?? (shown[0] ? parseSelection(shown[0].key) : null);
  const at = sel ? shown.findIndex((i) => i.key === sel.key) : -1;
  const nextItem = at === -1 ? shown.find((i) => i.key !== sel?.key) : shown[at + 1];

  const done: DoneRow[] = doneEvents.flatMap((e): DoneRow[] => {
    const at = when(e.created_at, now).replace(/^hoy /, "");
    if (e.action === "demo.published") {
      const d = doneDemos?.data?.find((x) => x.id === e.entity_id);
      if (!d) return [];
      const exp = (e.metadata as { expires_at?: string } | null)?.expires_at;
      return [{ key: `${e.action}:${e.entity_id}`, name: d.leads?.business_name ?? "—", meta: leadMeta(d.leads?.category, d.leads?.city), what: "Demo publicada", detail: exp ? `Link de 14 días, vence el ${dayMonth(exp)}` : "Link de 14 días", at, tag: { tone: statusTone("demo", "published"), text: "Publicada" }, mark: "Firmada", thumb: demoThumb(d.custom_page, d.template), shop: "publicada" }];
    }
    if (e.action === "message.sent_manual") {
      const m = doneMsgs?.data?.find((x) => x.id === e.entity_id);
      const l = m?.conversations?.leads;
      // Lo que se marcó como "no salió" no se hizo.
      if (!m || m.status === "failed") return [];
      return [{ key: `${e.action}:${e.entity_id}`, name: l?.business_name ?? "—", meta: leadMeta(l?.category, l?.city), what: messageWhat(m.conversations?.channel, m.followup_number), detail: "Mandado por vos", at, tag: { tone: statusTone("lead", "contacted"), text: "Contactado" }, mark: "Mandado", thumb: null, shop: "publicada" }];
    }
    const p = doneProjects?.data?.find((x) => x.id === e.entity_id);
    if (!p) return [];
    return [{ key: `${e.action}:${e.entity_id}`, name: p.leads?.business_name ?? "—", meta: leadMeta(p.leads?.category, p.leads?.city), what: "Condiciones de la propuesta", detail: p.name, at, tag: { tone: "listo", text: "Firmadas" }, mark: "Firmada", thumb: null, shop: null }];
  });

  const decisions = decisionCount(items);
  const autoPaused = !!settings.data?.automation_paused;
  const run = lastRun.data;
  const piloto = autoPaused
    ? "Piloto automático pausado"
    : run
      ? `Piloto automático activo, corrió ${when(run.started_at, now)}${run.status === "failed" ? " y falló" : ` y dejó ${run.prepared} ${run.prepared === 1 ? "demo preparada" : "demos preparadas"}`}`
      : "Piloto automático activo, todavía no corrió";

  const pipeline = LEAD_STATUSES.map((s, i) => ({
    key: s,
    label: statusLabel(s),
    value: byStatus[i].count ?? 0,
    tone: statusTone("lead", s),
    href: `/leads?status=${s}`,
  }));
  const pipelineFailed = byStatus.some((r) => r.error);
  const totalLeads = pipeline.reduce((s, p) => s + p.value, 0);
  // "Nuevo" se come la barra y ya tiene su bloque al lado: la barra muestra los que avanzaron, sin estados en cero.
  const newCount = pipeline.find((p) => p.key === "new")?.value ?? 0;
  const moved = pipeline.filter((p) => p.key !== "new" && p.value > 0);
  const freshCount = fresh.count ?? 0;

  return (
    <>
      <PageHeader
        title="Hoy"
        subtitle={
          <>
            <p>
              <strong className="font-semibold text-ink">{decisionsLine(decisions)}</strong> {firstDeadlineLine(items)}
            </p>
            {/* En celular va un dato por línea: un separador al principio o al final de una línea queda suelto. */}
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[13px] max-md:flex-col max-md:items-start">
              <span>{longDate(now)}</span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="max-md:hidden">·</span>
                <i aria-hidden className={`size-2 rounded-full ${autoPaused ? "bg-ink-3" : "bg-[#3d9a68]"}`} />
                {piloto}
              </span>
              {paused && (
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden className="max-md:hidden">·</span>
                  <Link href="/ajustes" className="inline-flex min-h-6 items-center font-semibold text-urgent underline underline-offset-3 max-md:min-h-11">
                    Envíos pausados
                  </Link>
                </span>
              )}
            </p>
          </>
        }
      >
        <SendCeiling c={sendCeiling(sentToday.count ?? 0)} className="md:justify-items-end md:text-right" />
      </PageHeader>

      {failed && (
        <p role="alert" className="mb-4 rounded-control border border-danger-line bg-danger-bg px-4 py-3 text-sm font-semibold text-danger">
          No se pudo cargar parte de Hoy. Lo que ves puede estar incompleto: recargá la página.
        </p>
      )}

      {sel && (
        <a
          href="#atril"
          className="sr-only focus-visible:not-sr-only focus-visible:mb-3 focus-visible:inline-flex focus-visible:min-h-11 focus-visible:items-center focus-visible:rounded-control focus-visible:bg-action focus-visible:px-4 focus-visible:text-sm focus-visible:font-semibold max-xl:hidden"
        >
          Ir a la decisión elegida
        </a>
      )}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_auto]">
        {groups.length || done.length ? (
          <Queue groups={groups} selected={sel?.key ?? null} done={done} paused={paused} />
        ) : failed ? null : (
          <EmptyState
            title="Nada para decidir hoy"
            detail="No hay firmas, respuestas ni demos esperando. Lo que sigue es sumar prospectos: buscalos en el mapa o revisá los nuevos."
          >
            <Link href="/leads/search" className={buttonVariants({ variant: "default" })}>
              Buscar en el mapa
            </Link>
            {freshCount > 0 && (
              <Link href="/leads?status=new&sort=score" className={buttonVariants({ variant: "outline" })}>
                Revisar los {freshCount} nuevos
              </Link>
            )}
          </EmptyState>
        )}
        {sel && (
          <div className="sticky top-20 grid gap-2 max-xl:hidden">
            <Suspense key={sel.key} fallback={<AtrilSkeleton />}>
              <Atril sel={sel} now={now} paused={paused} />
            </Suspense>
            {nextItem && (
              <Link
                href={{ query: { sel: nextItem.key } }}
                replace
                scroll={false}
                aria-keyshortcuts="j"
                className="inline-flex min-h-9 items-center gap-1 justify-self-end rounded-control px-2 text-[13px] text-ink-2 hover:bg-sunk hover:text-ink"
              >
                Siguiente: <span className="max-w-[260px] truncate font-semibold text-ink">{nextItem.name}</span>
                <ChevronRight className="size-4" aria-hidden />
              </Link>
            )}
          </div>
        )}
      </div>

      <QueueKeys keys={shown.map((i) => i.key)} selected={sel?.key ?? null} />

      <div className="mt-6 grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_auto]">
        <section aria-labelledby="pipeline-h" className="panel px-5 pt-4 pb-4.5">
          <div className="mb-3 flex flex-wrap items-baseline gap-x-2.5">
            <h2 id="pipeline-h" className="text-[15px] font-bold">
              Dónde está cada prospecto
            </h2>
            <span className="text-[13px] text-ink-2">
              {totalLeads} en total, {newCount} todavía {newCount === 1 ? "nuevo" : "nuevos"}
            </span>
            <Link href="/metricas" className="ml-auto inline-flex min-h-8 items-center text-[13px] font-semibold text-toldo underline underline-offset-3 max-md:min-h-11">
              Ver métricas
            </Link>
          </div>
          {pipelineFailed ? (
            <p role="alert" className="text-sm text-danger">
              No se pudo contar los prospectos.
            </p>
          ) : (
            moved.length ? (
              <StackedBar items={moved} label="Prospectos que pasaron de Nuevo, por estado" />
            ) : (
              <p className="text-sm text-ink-2">Ninguno pasó de Nuevo todavía.</p>
            )
          )}
        </section>

        <section aria-labelledby="nuevos-h" className="panel px-5 pt-4 pb-4.5 xl:w-[420px] min-[1440px]:w-[500px]">
          <div className="mb-2 flex flex-wrap items-baseline gap-x-2.5">
            <h2 id="nuevos-h" className="text-[15px] font-bold">
              Prospectos nuevos
            </h2>
            <span className="text-[13px] text-ink-2">{freshCount}</span>
            {freshCount > 0 && (
              <Link
                href="/leads?status=new&sort=score"
                className="ml-auto inline-flex min-h-8 items-center text-[13px] font-semibold text-toldo underline underline-offset-3 max-md:min-h-11"
              >
                Ver los {freshCount}
              </Link>
            )}
          </div>
          {fresh.data?.length ? (
            <ul className="m-0 list-none p-0">
              {fresh.data.map((l) => (
                <li key={l.id} className="border-line not-first:border-t">
                  <Link href={`/leads/${l.id}`} className="-mx-2 flex min-h-12 items-center gap-2.5 rounded-control px-2 py-1.5 hover:bg-sunk">
                    <span className="min-w-0">
                      <span className="name-display block truncate text-base">{l.business_name}</span>
                      <small className="block truncate text-[13px] text-ink-2">
                        {[leadMeta(l.category, l.city), l.has_website === false || !l.website_url ? "sin web" : "con web"].filter(Boolean).join(" · ")}
                      </small>
                    </span>
                    <ScoreRamp score={l.score} className="ml-auto" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-2">No hay prospectos nuevos.</p>
          )}
        </section>
      </div>
    </>
  );
}
