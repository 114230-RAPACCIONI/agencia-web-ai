import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { DemoRenderer } from "@/components/demo/render";
import { CUSTOM_PAGE_METAS, customPageMeta } from "@/components/demo/custom/metas";
import { NextAction } from "@/components/dashboard/next-action";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Stepper } from "@/components/dashboard/stepper";
import { SubmitButton } from "@/components/dashboard/submit-button";
import { Vidriera, type VidrieraState } from "@/components/dashboard/vidriera";
import { buttonVariants } from "@/components/ui/button";
import { buildCopyPrompt } from "@/lib/ai/demo-copy";
import { fetchActiveLessons } from "@/lib/ai/lessons";
import { requireAdmin } from "@/lib/auth";
import { buildDesignBrief } from "@/lib/demos/brief";
import { parseDemoContent } from "@/lib/demos/content";
import { loadRubroNotes } from "@/lib/demos/rubro-notes-file";
import { pageFitsLead } from "@/lib/demos/signature";
import { DEPLOY_CMD, SITE_TEXT, demoLink, siteState } from "@/lib/demos/site";
import { templateById } from "@/lib/demos/templates";
import { CHANNELS } from "@/lib/outreach/message";
import { approvalByMessage, channelStates, contentRows, designLabel, hasDesign, lastOutbound, shopState, unanswered, viewsText, viniloText } from "@/lib/ui/demos";
import { DEMO_STEPS, demoNextAction } from "@/lib/ui/next-action";
import { CHANNEL_LABEL, dayMonth, deadline, leadMeta, missingLine, when } from "@/lib/ui/today";
import { cn } from "@/lib/utils";
import {
  assignCustomPage,
  clearCustomPage,
  decideApproval,
  generateContent,
  importContent,
  publishDemo,
  regenerateLink,
  requestApproval,
  revokeDemo,
  saveContent,
} from "./actions";
import { AssignPage, ContentForm, CopyImport, DesignBrief } from "./content-form";
import { decideSendApproval, draftMessage, requestSendApproval, saveMessage, sendMessage } from "./outreach-actions";
import { ChannelPanel } from "./outreach-panel";
import { LinkPanel, RevokeForm, SiteLink } from "./publish-panel";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Componente de servidor: se arma una vez por pedido, así que "ahora" es la hora del pedido. */
const requestTime = () => Date.now();

const linkBtn = (variant: "outline" | "default" = "outline") => buttonVariants({ variant });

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

function Aviso({ children }: { children: React.ReactNode }) {
  return <p className="w-full rounded-control bg-sunk px-3 py-2.5 text-[13px] text-ink-2">{children}</p>;
}

/** La demo como se ve en el sitio público, escalada al vidrio: 1440 px de ancho en escritorio, el ancho real en celular. */
function Preview({
  d,
  name,
  state,
  vinilo,
}: {
  d: { template: string | null; content: unknown; design_spec: unknown; custom_page: string | null };
  name: string;
  state: VidrieraState;
  vinilo: string;
}) {
  const empty = "La vista previa aparece cuando se asigna la página a medida.";
  // Sin página no hay nada que mirar: el vidrio vacío queda corto y la pantalla es del resumen de diseño.
  if (!hasDesign(d)) return <Vidriera size="grande" state={state} name={name} vinilo={vinilo} empty={empty} />;
  return (
    <Vidriera
      size="grande"
      tall
      state={state}
      name={name}
      vinilo={vinilo}
      empty={empty}
      className="h-[78dvh] min-h-[420px] max-lg:rounded-none lg:h-[calc(100dvh-88px)]"
    >
      {hasDesign(d) ? (
        <div
          role="region"
          aria-label={`Vista previa de la demo de ${name}`}
          tabIndex={0}
          className="absolute inset-0 overflow-x-hidden overflow-y-auto overscroll-contain focus-visible:-outline-offset-4"
        >
          <div inert className="demo-stage pointer-events-none lg:w-[1440px] lg:[zoom:0.30556] xl:[zoom:0.38889] min-[1440px]:[zoom:0.44444]">
            <DemoRenderer template={d.template} content={d.content} designSpec={d.design_spec} customPage={d.custom_page} />
          </div>
        </div>
      ) : undefined}
    </Vidriera>
  );
}

function ContentSummary({ content, title }: { content: ReturnType<typeof parseDemoContent>; title: string }) {
  const rows = contentRows(content);
  return (
    <Block id="resumen-h" title={title} aside={content.reviewed ? "Revisado" : "Sin revisar"}>
      <dl className="m-0 grid grid-cols-1 gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2">
        {rows.map((r) => (
          <div key={r.label} className={cn("min-w-0", r.long && "sm:col-span-2")}>
            <dt className="text-xs text-ink-2">{r.label}</dt>
            <dd className={cn("m-0 mt-0.5 wrap-anywhere whitespace-pre-line", !r.value && "text-ink-3")}>{r.value ?? "Sin cargar"}</dd>
          </div>
        ))}
      </dl>
    </Block>
  );
}

export default async function DemoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase } = await requireAdmin();
  const now = requestTime();

  const { data: demo, error } = await supabase
    .from("demos")
    .select(
      "id,status,template,design_spec,custom_page,content,ai_draft,expires_at,public_slug,live_slug,lead_id,view_count,last_viewed_at,leads(id,business_name,category,city,region,address,phone,email,website_url,has_website)",
    )
    .eq("id", id)
    .maybeSingle();

  if (error)
    return (
      <>
        <Link href="/demos" className="mb-3 inline-flex min-h-8 items-center gap-1 text-[13px] text-ink-2 hover:text-ink hover:underline max-md:min-h-11">
          <ChevronLeft className="size-4" aria-hidden />
          Demos
        </Link>
        <p role="alert" className="rounded-control border border-danger-line bg-danger-bg px-4 py-3 text-sm font-semibold text-danger">
          No se pudo cargar la demo. Recargá la página.
        </p>
      </>
    );
  if (!demo) notFound();

  const lead = demo.leads;
  const name = lead?.business_name ?? "Demo";
  const content = parseDemoContent(demo.content);
  const designed = hasDesign(demo);
  const published = demo.status === "published";
  const draft = demo.status === "draft";
  const pendingDesign = draft && !designed;
  const site = siteState(demo, now);
  const link = demo.public_slug ? demoLink(demo.public_slug) : null;

  const [apRes, settingsRes, convRes, sendApRes, researchRes, usedRes, lessons, rubro] = await Promise.all([
    supabase
      .from("approvals")
      .select("status,expires_at")
      .eq("demo_id", demo.id)
      .eq("kind", "publish_demo")
      .is("consumed_at", null)
      .order("requested_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from("app_settings").select("outreach_paused").maybeSingle(),
    published
      ? supabase.from("conversations").select("channel,messages(id,status,body,direction,created_at,sent_at,handled_at,confirmed_at)").eq("lead_id", demo.lead_id)
      : Promise.resolve({ data: [], error: null }),
    published
      ? supabase.from("approvals").select("message_id,status").eq("lead_id", demo.lead_id).eq("kind", "send_message").is("consumed_at", null)
      : Promise.resolve({ data: [], error: null }),
    pendingDesign
      ? supabase.from("lead_research").select("data").eq("lead_id", demo.lead_id).order("created_at", { ascending: false }).limit(1).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    pendingDesign ? supabase.from("demos").select("custom_page").not("custom_page", "is", null) : Promise.resolve({ data: [], error: null }),
    draft && lead ? fetchActiveLessons(supabase, lead.category) : Promise.resolve([]),
    pendingDesign && lead ? loadRubroNotes(lead.category) : Promise.resolve(null),
  ]);
  const failed = [apRes, settingsRes, convRes, sendApRes, researchRes, usedRes].some((r) => r.error);
  // Sin poder leer el ajuste, se trata como pausado: nunca se ofrece mandar a ciegas.
  const paused = settingsRes.error ? true : (settingsRes.data?.outreach_paused ?? true);

  const convs = convRes.data ?? [];
  const approvals = approvalByMessage(sendApRes.data ?? []);
  const action = demoNextAction({ status: demo.status, hasDesign: designed, reviewed: content.reviewed, channels: channelStates(convs, approvals) });
  const design = designLabel(demo);
  const missing = missingLine(content);
  const contentFact = `${content.reviewed ? "Revisado" : "Sin revisar"}${missing ? ` · ${missing}` : ""}`;
  const designFact = design.kind ? `${design.kind} · ${design.name}` : design.name;
  const ap = apRes.data;

  let brief = "";
  let freePages: { key: string; label: string }[] = [];
  if (pendingDesign && lead) {
    brief = buildDesignBrief({ demoId: demo.id, lead, research: researchRes.data?.data ?? null, pages: CUSTOM_PAGE_METAS, rubro });
    const taken = new Set((usedRes.data ?? []).map((u) => u.custom_page));
    freePages = CUSTOM_PAGE_METAS.filter((m) => !taken.has(m.key) && pageFitsLead(m, lead.business_name)).map((m) => ({
      key: m.key,
      label: `${m.business} (${m.key})`,
    }));
  }
  const page = customPageMeta(demo.custom_page);

  /** Qué canal lleva la próxima acción: el primero cuyo propio estado da la misma acción. */
  const channelRows = CHANNELS.map((ch) => {
    const conv = convs.find((c) => c.channel === ch);
    const m = conv ? lastOutbound(conv.messages) : undefined;
    // Lo que contestó después del último envío: sigue a la vista mientras se redacta y se firma la respuesta.
    const reply = conv ? unanswered(conv.messages.filter((x) => x.direction === "inbound" || x.status === "sent")) : undefined;
    const to = (ch === "whatsapp" ? lead?.phone : lead?.email) || null;
    const own = demoNextAction({
      status: "published",
      hasDesign: true,
      reviewed: true,
      channels: m ? [{ status: m.status, approval: approvals.get(m.id) ?? null, replied: m.status === "sent" && !!reply }] : [],
    });
    return { ch, m, reply, to, matches: own.key === action.key && (!!to || !!m) };
  });
  const primaryChannel = channelRows.find((r) => r.matches)?.ch;

  let facts: [string, React.ReactNode][] | undefined;
  let next: React.ReactNode = null;
  switch (action.key) {
    case "design":
      next = (
        <div className="grid w-full gap-4">
          {brief && <DesignBrief brief={brief} />}
          <AssignPage action={assignCustomPage.bind(null, demo.id)} options={freePages} />
        </div>
      );
      break;
    case "review":
    case "request_approval":
      facts = [
        ["Diseño", designFact],
        ["Contenido", contentFact],
      ];
      next = (
        <>
          <form action={requestApproval.bind(null, demo.id)}>
            <SubmitButton pendingText="Pidiendo…" disabled={!content.reviewed}>
              Pedir aprobación
            </SubmitButton>
          </form>
        </>
      );
      break;
    case "approve": {
      const dl = deadline(ap?.status === "pending" ? ap.expires_at : null, now);
      const expired = !dl || dl.text === "venció";
      facts = [
        ["Diseño", designFact],
        ["Contenido", contentFact],
        ["Link", "Fijo, 14 días desde que publicás. Anda cuando lo subís"],
        ["Tu firma", expired ? "Venció: rechazala y pedila de nuevo" : `${dl.text.replace(/^vence/, "Vence")} si no la usás`],
      ];
      next = (
        <>
          <Aviso>Si cambia el contenido, la aprobación deja de valer y hay que volver a firmar.</Aviso>
          <form action={decideApproval.bind(null, demo.id, true)}>
            <SubmitButton variant="firma" pendingText="Firmando…" disabled={expired}>
              Firmar la demo
            </SubmitButton>
          </form>
          <form action={decideApproval.bind(null, demo.id, false)}>
            <SubmitButton variant="ghost" pendingText="Rechazando…">
              Rechazar y volver a borrador
            </SubmitButton>
          </form>
        </>
      );
      break;
    }
    case "publish": {
      const dl = deadline(ap?.status === "approved" ? ap.expires_at : null, now, "vigente");
      const gone = !dl || dl.text === "firma vencida";
      facts = [
        ["Diseño", designFact],
        ["Tu firma", gone ? "Vencida" : dl.text.replace(/^firma vigente/, "Vigente")],
      ];
      next = gone ? (
        <Aviso>La firma venció sin publicar. La demo no se puede publicar con esta aprobación.</Aviso>
      ) : (
        <LinkPanel action={publishDemo.bind(null, demo.id)} label="Publicar" pendingText="Publicando…" variant="firma" />
      );
      break;
    }
    case "closed":
      next = (
        <Link href={`/leads/${demo.lead_id}`} className={linkBtn()}>
          Ir al prospecto
        </Link>
      );
      break;
    default: {
      const dl = deadline(demo.expires_at, now);
      facts = [
        ["Link", demo.expires_at ? `Vence el ${dayMonth(demo.expires_at)}${dl && dl.text !== "venció" ? ` (${dl.text.replace(/^vence /, "")})` : ""}` : "Sin vencimiento"],
        ["En la web", SITE_TEXT[site].label],
        ["Aperturas", viewsText(demo.view_count, demo.last_viewed_at, now)],
      ];
      if (paused) facts.push(["Envíos", "Pausados en Ajustes"]);
      next = (
        <div className="grid w-full divide-y divide-line border-t border-line pt-3.5">
          {channelRows.map(({ ch, m, reply, to }) => (
            <ChannelPanel
              key={ch}
              label={CHANNEL_LABEL[ch] ?? ch}
              to={to}
              missing={ch === "whatsapp" ? "Sin teléfono" : "Sin email"}
              leadHref={`/leads/${demo.lead_id}`}
              message={
                m
                  ? { id: m.id, status: m.status, body: m.body, sentText: when(m.sent_at ?? m.created_at, now), unconfirmed: m.status === "sent" && !m.confirmed_at }
                  : null
              }
              reply={reply ? { body: reply.body, when: when(reply.created_at, now) } : null}
              approval={m ? (approvals.get(m.id) ?? null) : null}
              paused={paused}
              offline={site === "en_la_web" ? null : SITE_TEXT[site].detail}
              primary={ch === primaryChannel}
              actions={{
                draft: draftMessage.bind(null, demo.id, ch),
                ...(m && {
                  save: saveMessage.bind(null, demo.id, m.id),
                  request: requestSendApproval.bind(null, demo.id, m.id),
                  approve: decideSendApproval.bind(null, demo.id, m.id, true),
                  reject: decideSendApproval.bind(null, demo.id, m.id, false),
                  send: sendMessage.bind(null, demo.id, m.id),
                }),
              }}
            />
          ))}
        </div>
      );
    }
  }

  return (
    <>
      <PageHeader
        nameTitle
        back={{ href: "/demos", label: "Demos" }}
        title={name}
        subtitle={
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span>{[leadMeta(lead?.category, lead?.city), designFact].filter(Boolean).join(" · ")}</span>
            <StatusBadge kind="demo" status={demo.status} />
          </p>
        }
        className="mb-4"
      >
        <Link href={`/leads/${demo.lead_id}`} className={linkBtn()}>
          Ver prospecto
        </Link>
      </PageHeader>

      <Stepper steps={DEMO_STEPS} current={action.step} label="Pasos de la demo" className="mb-5" />

      {failed && (
        <p role="alert" className="mb-4 rounded-control border border-danger-line bg-danger-bg px-4 py-3 text-sm font-semibold text-danger">
          No se pudo cargar parte de la demo. Lo que ves puede estar incompleto: recargá la página.
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_452px] lg:grid-rows-[auto_1fr] xl:grid-cols-[minmax(0,1fr)_572px] min-[1440px]:grid-cols-[minmax(0,1fr)_652px]">
        <NextAction title={action.title} detail={action.detail} emphasis={action.emphasis} facts={facts} className="lg:col-start-1 lg:row-start-1">
          {next}
        </NextAction>

        {/* En celular va de borde a borde: así la demo se ve al ancho real de la pantalla, el mismo que miden sus media queries. */}
        <aside
          aria-label="Vista previa"
          className={cn(
            "min-w-0 max-md:-mx-4 md:max-lg:-mx-8 lg:sticky lg:top-[72px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start",
            !designed && "max-lg:hidden",
          )}
        >
          <Preview d={demo} name={name} state={shopState(demo)} vinilo={viniloText(demo, dayMonth(demo.expires_at))} />
        </aside>

        <div className="grid min-w-0 grid-cols-1 gap-4 self-start lg:col-start-1 lg:row-start-2">
          {published && (
            <Block id="link-h" title="Link público" aside={demo.expires_at ? `Vence el ${dayMonth(demo.expires_at)}` : undefined}>
              <p className={cn("mb-3 text-sm", site === "en_la_web" ? "text-ink-2" : "font-semibold text-urgent")}>
                <b className="font-bold">{SITE_TEXT[site].label}.</b> {SITE_TEXT[site].detail}
              </p>
              {link ? (
                <SiteLink link={link} />
              ) : (
                <Aviso>Falta configurar DEMOS_SITE_URL: sin eso no se puede armar el link.</Aviso>
              )}
              <p className="mt-3 mb-3 text-[13px] text-ink-2">
                Es el mismo en cada mensaje. Si generás uno nuevo, el anterior sale de la web en la próxima subida.
              </p>
              <LinkPanel action={regenerateLink.bind(null, demo.id)} label="Generar link nuevo" pendingText="Generando…" variant="outline" />
            </Block>
          )}

          {!published && site === "falta_bajar" && (
            <Block id="web-h" title="En la web">
              <Aviso>
                Esta demo ya no se ofrece, pero su link sigue online hasta que corras <code className="font-mono">{DEPLOY_CMD}</code>.
              </Aviso>
            </Block>
          )}

          {draft && demo.custom_page && (
            <Block id="diseno-h" title="Diseño" aside={design.kind ?? undefined}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm">
                  {page ? (
                    <>
                      <b className="font-semibold">{design.name}</b>
                      <span className="text-ink-2">
                        {" "}
                        · página de {page.business} ({page.key})
                      </span>
                    </>
                  ) : (
                    <b className="font-semibold">{design.name}</b>
                  )}
                </p>
                {demo.custom_page && (
                  <form action={clearCustomPage.bind(null, demo.id)}>
                    <SubmitButton variant="ghost" size="sm" pendingText="Quitando…">
                      Quitar página
                    </SubmitButton>
                  </form>
                )}
              </div>
            </Block>
          )}

          {draft && (
            <>
              {pendingDesign ? (
                <details className="panel group px-5 py-3">
                  <summary className="flex min-h-9 cursor-pointer flex-wrap items-center gap-x-2.5 text-[15px] font-bold max-md:min-h-11 max-md:py-1">
                    Adelantar el contenido
                    <span className="text-[13px] font-normal text-ink-2 max-md:basis-full">Se puede cargar antes de tener la página</span>
                  </summary>
                  <div className="-mx-5 -mb-3 pt-2 [&>form]:rounded-none [&>form]:border-x-0 [&>form]:border-b-0">
                    <ContentForm action={saveContent.bind(null, demo.id)} content={content} hasAiDraft={demo.ai_draft != null} />
                  </div>
                </details>
              ) : (
                <ContentForm action={saveContent.bind(null, demo.id)} content={content} hasAiDraft={demo.ai_draft != null} />
              )}
              {lead && (
                <CopyImport
                  action={importContent.bind(null, demo.id)}
                  generate={generateContent.bind(null, demo.id)}
                  prompt={buildCopyPrompt(lead, templateById(demo.template)?.sampleServices ?? [], lessons)}
                />
              )}
            </>
          )}

          {!draft && <ContentSummary content={content} title={demo.status === "pending_approval" ? "Lo que firmás" : published ? "Contenido publicado" : "Contenido"} />}
        </div>
      </div>

      {published && (
        <section aria-labelledby="revocar-h" className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-frame border border-danger-line bg-surface px-5 py-4.5">
          <div className="min-w-0 flex-1 basis-80">
            <h2 id="revocar-h" className="text-[15px] font-bold">
              Revocar la demo
            </h2>
            <p className="mt-0.5 max-w-[70ch] text-[13px] text-ink-2">
              Sale de la web en la próxima subida ({DEPLOY_CMD}), también el link de los mensajes ya mandados.
            </p>
          </div>
          <RevokeForm action={revokeDemo.bind(null, demo.id)} />
        </section>
      )}
    </>
  );
}
