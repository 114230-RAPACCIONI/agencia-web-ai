import Link from "next/link";
import { ExternalLink, TriangleAlert } from "lucide-react";
import { DemoRenderer } from "@/components/demo/render";
import { CUSTOM_PAGE_METAS, customPageMeta } from "@/components/demo/custom/metas";
import { NextAction } from "@/components/dashboard/next-action";
import { Thread } from "@/components/dashboard/thread";
import { Vidriera } from "@/components/dashboard/vidriera";
import { buttonVariants } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { buildDesignBrief } from "@/lib/demos/brief";
import { loadRubroNotes } from "@/lib/demos/rubro-notes-file";
import { parseDemoContent } from "@/lib/demos/content";
import { SITE_TEXT, siteState } from "@/lib/demos/site";
import { templateById } from "@/lib/demos/templates";
import { LINK_MARK } from "@/lib/outreach/message";
import { CHANNEL_LABEL, dayMonth, deadline, missingLine, when, type Selection, type ShopState } from "@/lib/ui/today";
import { answersReply, demoKind } from "@/lib/ui/today-queue";
import { DesignBrief } from "../demos/[id]/content-form";
import { SentCheck } from "../demos/[id]/outreach-panel";
import { demoThumb } from "@/lib/ui/thumbs";
import { convHref, REPLY_HOW } from "@/lib/ui/conversations";
import { DecisionForm, type DecisionButton } from "./decision-form";
import { DesktopOnly } from "./desktop-only";
import { AtrilArrived } from "./queue-keys";

type Admin = Awaited<ReturnType<typeof requireAdmin>>;

/** Ancho fijo del atril: la vista previa en vivo se escala a ese vidrio (1440 px de demo). */
export const ATRIL = "w-[420px] min-[1440px]:w-[500px]";
const LIVE_SCALE = "scale-[0.2833] min-[1440px]:scale-[0.3389]";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <aside id="atril" tabIndex={-1} aria-label="Decisión elegida" className={`grid gap-4 rounded-frame focus-visible:outline-offset-[6px] ${ATRIL}`}>
      {children}
    </aside>
  );
}

function Aviso({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex gap-2 rounded-control bg-sunk px-3 py-2.5 text-[13px] text-ink-2">
      <TriangleAlert className="mt-px size-4 shrink-0 text-ink" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/**
 * Lo que va adentro de cada NextAction del atril, siempre con la misma forma: así el formulario queda en el
 * mismo lugar del árbol entre un paso y el siguiente, y el link o el envío recién hechos no se pierden al refrescar.
 */
function Act({
  aviso,
  before,
  buttons = [],
  fields,
  sel,
  children,
}: {
  sel: string;
  aviso?: React.ReactNode;
  before?: React.ReactNode;
  buttons?: readonly DecisionButton[];
  fields: Record<string, string>;
  children?: React.ReactNode;
}) {
  return (
    <div className="grid w-full gap-3">
      {aviso ? <Aviso>{aviso}</Aviso> : null}
      {before ?? null}
      <DecisionForm buttons={buttons} fields={fields} selKey={sel}>
        {children}
      </DecisionForm>
    </div>
  );
}

const linkBtn = (variant: "outline" | "default" | "ghost" = "outline") => buttonVariants({ variant });

function Live(props: { template: string | null; content: unknown; designSpec: unknown; customPage: string | null }) {
  const thumb = demoThumb(props.customPage, props.template);
  return (
    <>
      <span className="sr-only">Vista previa de la demo</span>
      <DesktopOnly
        fallback={
          // eslint-disable-next-line @next/next/no-img-element -- captura ya achicada, mientras monta la vista en vivo
          thumb ? <img src={thumb} alt="" loading="lazy" className="absolute inset-0 size-full object-cover object-top-left" /> : null
        }
      >
        <div inert className={`demo-stage pointer-events-none absolute top-0 left-0 w-[1440px] origin-top-left ${LIVE_SCALE}`}>
          <DemoRenderer template={props.template} content={props.content} designSpec={props.designSpec} customPage={props.customPage} />
        </div>
      </DesktopOnly>
    </>
  );
}

export function Gone() {
  return (
    <Shell>
      <NextAction emphasis="pasiva" title="Ya no está en la cola" detail="Se resolvió o se borró. Elegí otra fila." />
    </Shell>
  );
}

function design(d: { custom_page: string | null; template: string | null; design_spec: unknown }): string {
  const meta = customPageMeta(d.custom_page);
  if (meta) return `A medida · ${meta.signature.motif.split(":")[0]}`;
  if (d.custom_page) return `A medida · ${d.custom_page} (no registrada)`;
  if (d.template) return `Plantilla · ${templateById(d.template)?.label ?? d.template}`;
  if (d.design_spec) return "Generada";
  return "Sin diseño";
}

async function DemoAtril({ a, id, now }: { a: Admin; id: string; now: number }) {
  const sel = `demo:${id}`;
  const { data: d } = await a.supabase
    .from("demos")
    .select(
      "id,status,custom_page,template,design_spec,content,expires_at,public_slug,live_slug,view_count,lead_id,leads(business_name,category,city,region,address,phone,email,website_url,has_website)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!d) return <Gone />;
  const { data: ap } = await a.supabase
    .from("approvals")
    .select("status,expires_at")
    .eq("demo_id", d.id)
    .eq("kind", "publish_demo")
    .is("consumed_at", null)
    .order("requested_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const name = d.leads?.business_name ?? "Demo";
  const c = parseDemoContent(d.content);
  const hasDesign = !!(d.custom_page || d.template || d.design_spec);
  const missing = missingLine(c);
  const shop: ShopState =
    d.status === "published" ? "publicada" : d.status === "revoked" || d.status === "expired" ? "cerrada" : hasDesign ? "borrador" : "vacia";
  const vinilo = d.status === "published" && d.expires_at ? `Publicada · vence ${dayMonth(d.expires_at)}` : undefined;
  const contenido = `${c.reviewed ? "Revisado" : "Sin revisar"}${missing ? ` · ${missing}` : ""}`;
  const bajada = d.custom_page
    ? "Página a medida, diseñada desde cero para este negocio."
    : d.template
      ? "Hecha con una plantilla: no es una página a medida para este negocio."
      : `${demoKind(d)}.`;
  const ver = (
    <Link href={`/demos/${d.id}`} className={linkBtn()}>
      Ver la demo entera <ExternalLink aria-hidden />
    </Link>
  );

  let body: React.ReactNode;
  if (d.status === "pending_approval") {
    const dl = deadline(ap?.status === "pending" ? ap.expires_at : null, now);
    const expired = !dl || dl.text === "venció";
    const buttons: DecisionButton[] = [
      { op: "sign_publish", label: "Firmar y publicar", variant: "firma", disabled: expired },
      { op: "reject_demo", label: "Rechazar", variant: "ghost" },
    ];
    body = (
      <NextAction
        emphasis="firma"
        title={`Firmar y publicar la demo de ${name}`}
        detail={bajada}
        facts={[
          ["Diseño", design(d)],
          ["Contenido", contenido],
          ["Link", "Fijo, 14 días desde que publicás. Anda cuando lo subís"],
          ["Tu firma", expired ? "Venció: rechazala y pedila de nuevo" : `${dl.text.replace(/^vence/, "Vence")} si no la usás`],
        ]}
      >
        <Act sel={sel} aviso="Si cambia el contenido, la aprobación deja de valer y hay que volver a firmar." buttons={buttons} fields={{ id: d.id }}>
          {ver}
        </Act>
      </NextAction>
    );
  } else if (d.status === "approved") {
    const dl = deadline(ap?.status === "approved" ? ap.expires_at : null, now, "vigente");
    body = (
      <NextAction
        emphasis="firma"
        title={`Publicar la demo de ${name}`}
        detail="Ya está firmada. Publicar le da un link fijo que vence a los 14 días; anda cuando subís el sitio."
        facts={[
          ["Diseño", design(d)],
          ["Contenido", contenido],
          ["Tu firma", dl ? dl.text.replace(/^firma vigente/, "Vigente") : "Vencida"],
        ]}
      >
        <Act sel={sel} buttons={[{ op: "publish", label: "Publicar", variant: "firma", disabled: !dl || dl.text === "firma vencida" }]} fields={{ id: d.id }}>
          {ver}
        </Act>
      </NextAction>
    );
  } else if (d.status === "draft" && !hasDesign) {
    const [{ data: research }, { data: used }, rubro] = await Promise.all([
      a.supabase.from("lead_research").select("data").eq("lead_id", d.lead_id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      a.supabase.from("demos").select("custom_page").not("custom_page", "is", null),
      loadRubroNotes(d.leads?.category),
    ]);
    const brief = d.leads ? buildDesignBrief({ demoId: d.id, lead: d.leads, research: research?.data ?? null, pages: CUSTOM_PAGE_METAS, rubro }) : "";
    const free = CUSTOM_PAGE_METAS.filter((m) => !(used ?? []).some((u) => u.custom_page === m.key)).length;
    body = (
      <NextAction
        emphasis="normal"
        title={`Diseñar la página de ${name}`}
        detail="Copiá el resumen y pegalo en una sesión de Droid o Claude Code. La página se diseña desde cero y queda en el código; después la elegís en la demo."
        facts={[["Páginas sin asignar", String(free)]]}
      >
        <Act sel={sel} before={brief ? <DesignBrief brief={brief} /> : null} fields={{ id: d.id }}>
          <Link href={`/demos/${d.id}`} className={linkBtn()}>
            Elegir la página en la demo
          </Link>
        </Act>
      </NextAction>
    );
  } else if (d.status === "draft" && !c.reviewed) {
    body = (
      <NextAction
        emphasis="normal"
        title={`Revisar el contenido de ${name}`}
        detail="Corregí los textos, marcá el contenido como revisado y guardá. Después se pide la firma."
        facts={[
          ["Diseño", design(d)],
          ["Contenido", contenido],
        ]}
      >
        <Act sel={sel} fields={{ id: d.id }}>
          <Link href={`/demos/${d.id}`} className={linkBtn("default")}>
            Revisar el contenido
          </Link>
        </Act>
      </NextAction>
    );
  } else if (d.status === "draft") {
    body = (
      <NextAction
        emphasis="normal"
        title={`Pedir la firma para ${name}`}
        detail="El contenido está revisado. La firma vale solo para este contenido y esta página."
        facts={[
          ["Diseño", design(d)],
          ["Contenido", contenido],
        ]}
      >
        <Act sel={sel} buttons={[{ op: "request_demo", label: "Pedir firma", variant: "default" }]} fields={{ id: d.id }}>
          {ver}
        </Act>
      </NextAction>
    );
  } else if (d.status === "published") {
    const site = siteState(d, now);
    body = (
      <NextAction
        emphasis="normal"
        title={`La demo de ${name} está publicada`}
        detail={site === "en_la_web" ? "Lo que sigue es redactar el primer mensaje: el link se agrega al mandarlo." : SITE_TEXT[site].detail}
        facts={[
          ["En la web", SITE_TEXT[site].label],
          ["Vence", d.expires_at ? dayMonth(d.expires_at) : "—"],
          ["Aperturas", d.view_count ? String(d.view_count) : "todavía ninguna"],
        ]}
      >
        <Act sel={sel} fields={{ id: d.id }}>
          <Link href={`/demos/${d.id}`} className={linkBtn("default")}>
            Redactar el mensaje
          </Link>
        </Act>
      </NextAction>
    );
  } else {
    body = (
      <NextAction emphasis="pasiva" title={`La demo de ${name} ya no es pública`} detail={d.status === "expired" ? "Venció el link." : "Se revocó el link."}>
        <Act sel={sel} fields={{ id: d.id }} />
      </NextAction>
    );
  }

  return (
    <Shell>
      <Vidriera size="grande" short state={shop} name={name} vinilo={vinilo}>
        {hasDesign ? <Live template={d.template} content={d.content} designSpec={d.design_spec} customPage={d.custom_page} /> : undefined}
      </Vidriera>
      {body}
    </Shell>
  );
}

async function MessageAtril({ a, id, now, paused }: { a: Admin; id: string; now: number; paused: boolean }) {
  const sel = `msg:${id}`;
  const { data: m } = await a.supabase
    .from("messages")
    .select("id,status,body,followup_number,created_at,sent_at,confirmed_at,conversations(channel,lead_id,leads(business_name,phone,email))")
    .eq("id", id)
    .eq("direction", "outbound")
    .maybeSingle();
  const conv = m?.conversations;
  if (!m || !conv) return <Gone />;
  const [{ data: aps }, { data: demo }, { data: inbound }] = await Promise.all([
    a.supabase
      .from("approvals")
      .select("status,expires_at")
      .eq("message_id", m.id)
      .eq("kind", "send_message")
      .is("consumed_at", null)
      .in("status", ["pending", "approved"])
      .order("requested_at", { ascending: false }),
    a.supabase.from("demos").select("id,status,public_slug,live_slug,expires_at").eq("lead_id", conv.lead_id).eq("status", "published").limit(1).maybeSingle(),
    a.supabase
      .from("messages")
      .select("created_at,sent_at,conversations!inner(lead_id)")
      .eq("conversations.lead_id", conv.lead_id)
      .eq("direction", "inbound")
      .eq("status", "received"),
  ]);
  const name = conv.leads?.business_name ?? "—";
  const channel = CHANNEL_LABEL[conv.channel] ?? conv.channel;
  const to = conv.channel === "whatsapp" ? conv.leads?.phone : conv.leads?.email;
  const approved = aps?.find((x) => x.status === "approved");
  const pending = aps?.find((x) => x.status === "pending");
  const reply = answersReply(
    (inbound ?? []).map((r) => ({ leadId: conv.lead_id, at: r.sent_at ?? r.created_at })),
    { lead_id: conv.lead_id, created_at: m.created_at, followup_number: m.followup_number },
  );
  const what = m.followup_number ? `el seguimiento ${m.followup_number}` : reply ? "la respuesta" : "el primer mensaje";
  const demoId = demo?.id ?? "";
  const site = demo ? siteState(demo, now) : null;
  const offline = site && site !== "en_la_web" ? SITE_TEXT[site].detail : null;

  let action: React.ReactNode;
  if (m.status === "pending_approval" && approved) {
    const dl = deadline(approved.expires_at, now, "vigente");
    action = (
      <NextAction
        emphasis="firma"
        title={`Mandar ${what} a ${name}`}
        detail="Está firmado. Se marca como enviado y se abre la app con el texto y el link a la demo."
        facts={[
          ["Canal", `${channel} · ${to || "sin contacto"}`],
          ["Tu firma", dl ? dl.text.replace(/^firma vigente/, "Vigente") : "Vencida"],
        ]}
      >
        <Act
          sel={sel}
          aviso={
            paused ? (
              <>
                Los envíos están pausados.{" "}
                <Link href="/ajustes" className="font-semibold text-ink underline">
                  Reanudalos en Ajustes
                </Link>
                .
              </>
            ) : offline ? (
              offline
            ) : (
              "Queda como enviado apenas se abre la app. Si al final no lo mandás, marcá que no salió."
            )
          }
          buttons={[{ op: "send", label: "Mandar", variant: "firma", disabled: paused || !demoId || !to || !!offline }]}
          fields={{ id: m.id, demo: demoId }}
        />
      </NextAction>
    );
  } else if (m.status === "pending_approval" && pending) {
    const dl = deadline(pending.expires_at, now);
    action = (
      <NextAction
        emphasis="firma"
        title={`Firmar ${what} para ${name}`}
        detail="Leé el texto entero. Al firmar autorizás mandarlo tal cual."
        facts={[
          ["Canal", `${channel} · ${to || "sin contacto"}`],
          ["Tu firma", dl ? dl.text.replace(/^vence/, "Vence") : "—"],
        ]}
      >
        <Act
          sel={sel}
          aviso="Si lo editás después, la firma deja de valer. Para corregirlo, rechazalo: vuelve a borrador en la demo."
          buttons={[
            { op: "sign_msg", label: "Firmar", variant: "firma", disabled: !demoId || dl?.text === "venció" },
            { op: "reject_msg", label: "Rechazar y editar", variant: "ghost", disabled: !demoId },
          ]}
          fields={{ id: m.id, demo: demoId }}
        />
      </NextAction>
    );
  } else {
    action = (
      <NextAction
        emphasis="pasiva"
        title={
          m.status === "sent" ? `Mensaje mandado a ${name}` : m.status === "failed" ? `El mensaje a ${name} no salió` : `El mensaje para ${name} volvió a borrador`
        }
        detail={
          m.status === "failed"
            ? "Quedó un borrador con el mismo texto en la demo: pedí la firma de nuevo para mandarlo."
            : m.status !== "sent"
            ? "Editalo y pedí la firma de nuevo desde la demo."
            : m.confirmed_at
              ? `Salió ${when(m.sent_at, now)}. Cuando conteste, registrá la respuesta.`
              : `Quedó como enviado ${when(m.sent_at, now)}, al abrir la app.`
        }
      >
        <Act sel={sel} fields={{ id: m.id, demo: demoId }} before={m.status === "sent" && !m.confirmed_at ? <SentCheck messageId={m.id} name={name} /> : undefined}>
          {demoId && (
            <Link href={`/demos/${demoId}`} className={linkBtn()}>
              Abrir la demo
            </Link>
          )}
        </Act>
      </NextAction>
    );
  }

  return (
    <Shell>
      <figure className="m-0 grid gap-2 rounded-frame border border-line bg-surface p-4">
        <figcaption className="text-xs font-semibold text-ink-2">
          Texto que sale por {channel}
        </figcaption>
        <p className="max-h-[300px] overflow-y-auto text-[15px] leading-relaxed whitespace-pre-wrap">
          {m.body.split(LINK_MARK).map((part, i) => (
            <span key={i}>
              {i > 0 && <span className="rounded-[4px] bg-sunk px-1.5 py-0.5 text-[13px] font-semibold text-toldo">link a la demo</span>}
              {part}
            </span>
          ))}
        </p>
      </figure>
      {action}
    </Shell>
  );
}

async function ReplyAtril({ a, leadId, now }: { a: Admin; leadId: string; now: number }) {
  const sel = `lead:${leadId}`;
  const [{ data: lead }, { data: demo }] = await Promise.all([
    a.supabase.from("leads").select("id,business_name,conversations(channel,messages(id,direction,status,body,sent_at,created_at))").eq("id", leadId).maybeSingle(),
    a.supabase.from("demos").select("id").eq("lead_id", leadId).eq("status", "published").order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (!lead) return <Gone />;
  const thread = lead.conversations
    .flatMap((c) => c.messages.map((m) => ({ ...m, channel: c.channel })))
    .filter((m) => m.status === "sent" || m.status === "received")
    .sort((x, y) => (x.sent_at ?? x.created_at).localeCompare(y.sent_at ?? y.created_at))
    .slice(-3);
  const conv = (
    <Link href={convHref("pendientes", lead.id)} className={linkBtn(demo ? "outline" : "default")}>
      Ver la conversación entera
    </Link>
  );
  return (
    <Shell>
      <div className="rounded-frame border border-line bg-surface p-4">
        <Thread
          them={lead.business_name}
          messages={thread.map((m) => ({
            id: m.id,
            direction: m.direction === "inbound" ? "inbound" : "outbound",
            body: m.body,
            when: when(m.sent_at ?? m.created_at, now),
            channel: CHANNEL_LABEL[m.channel] ?? m.channel,
          }))}
        />
      </div>
      <NextAction emphasis="normal" title={`Contestarle a ${lead.business_name}`} detail={REPLY_HOW}>
        <Act
          sel={sel}
          aviso={demo ? undefined : "No tiene una demo publicada: sin ella no se puede mandar un mensaje desde el panel."}
          fields={{ id: lead.id }}
          buttons={[{ op: "handled", label: "Ya le contesté por fuera", variant: "outline", after: true }]}
        >
          {demo && (
            <Link href={`/demos/${demo.id}`} className={linkBtn("default")}>
              Redactar la respuesta
            </Link>
          )}
          {conv}
        </Act>
      </NextAction>
    </Shell>
  );
}
async function TermsAtril({ a, projectId, now }: { a: Admin; projectId: string; now: number }) {
  const sel = `terms:${projectId}`;
  const { data: p } = await a.supabase.from("projects").select("id,name,status,price_amount,currency,notes,lead_id,leads(business_name)").eq("id", projectId).maybeSingle();
  if (!p) return <Gone />;
  const { data: ap } = await a.supabase
    .from("approvals")
    .select("status,expires_at")
    .eq("project_id", p.id)
    .eq("kind", "accept_terms")
    .order("requested_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const name = p.leads?.business_name ?? "—";
  const price = p.price_amount == null ? "sin precio" : `${p.currency ?? ""} ${new Intl.NumberFormat("es-AR").format(p.price_amount)}`;
  const facts: [string, React.ReactNode][] = [
    ["Proyecto", p.name],
    ["Precio", price],
  ];
  if (p.notes) facts.push(["Notas", p.notes]);
  const proposal = (
    <Link href={`/leads/${p.lead_id}`} className={linkBtn()}>
      Ver la propuesta
    </Link>
  );
  if (ap?.status !== "pending")
    return (
      <Shell>
        <NextAction
          emphasis="pasiva"
          title={ap?.status === "approved" ? `Condiciones de ${name} firmadas` : `Condiciones de ${name}`}
          detail={ap?.status === "approved" ? "Ya podés pasar el proyecto a «En curso» desde la propuesta." : "No hay una firma pendiente."}
          facts={facts}
        >
          <Act sel={sel} fields={{ id: p.id, lead: p.lead_id }}>{proposal}</Act>
        </NextAction>
      </Shell>
    );
  const dl = deadline(ap.expires_at, now);
  facts.push(["Tu firma", dl ? dl.text.replace(/^vence/, "Vence") : "—"]);
  return (
    <Shell>
      <NextAction
        emphasis="firma"
        title={`Firmar las condiciones de ${name}`}
        detail={`${name} aceptó la propuesta. Con tu firma, el proyecto puede pasar a «En curso».`}
        facts={facts}
      >
        <Act
          sel={sel}
          buttons={[
            { op: "sign_terms", label: "Firmar condiciones", variant: "firma", disabled: dl?.text === "venció" },
            { op: "reject_terms", label: "Rechazar", variant: "ghost" },
          ]}
          fields={{ id: p.id, lead: p.lead_id }}
        >
          {proposal}
        </Act>
      </NextAction>
    </Shell>
  );
}

/** La decisión elegida en la cola, con lo que hace falta para tomarla sin salir de Hoy. */
export async function Atril({ sel, now, paused }: { sel: Selection; now: number; paused: boolean }) {
  const a = await requireAdmin();
  const body = {
    demo: () => <DemoAtril a={a} id={sel.id} now={now} />,
    msg: () => <MessageAtril a={a} id={sel.id} now={now} paused={paused} />,
    lead: () => <ReplyAtril a={a} leadId={sel.id} now={now} />,
    terms: () => <TermsAtril a={a} projectId={sel.id} now={now} />,
  }[sel.type]();
  return (
    <>
      {body}
      <AtrilArrived selKey={sel.key} />
    </>
  );
}

export function AtrilSkeleton() {
  return (
    <div className={`grid gap-4 ${ATRIL}`} aria-hidden>
      <div className="aspect-[16/11] rounded-frame bg-aluminio/90" />
      <div className="h-64 rounded-frame border border-line bg-surface" />
    </div>
  );
}
