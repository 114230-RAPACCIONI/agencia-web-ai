import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { NextAction } from "@/components/dashboard/next-action";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatusBadge, ToneTag } from "@/components/dashboard/status-badge";
import { Thread } from "@/components/dashboard/thread";
import { buttonVariants } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { buildThreads, convHref, handledAt, parseConvFilter, REPLY_HOW, threadEntries, type ConvFilter } from "@/lib/ui/conversations";
import { unsentRows } from "@/lib/ui/nav";
import { CHANNEL_LABEL, excerpt, leadMeta, when } from "@/lib/ui/today";
import { cn } from "@/lib/utils";
import { markReplyHandled, registerReply, undoReplyHandled } from "../leads/[id]/actions";
import { LeadActionButton, ReplyForm } from "../leads/[id]/reply-forms";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LEAD_REF = "business_name,category,city,status";

/** Componente de servidor: se arma una vez por pedido, así que "ahora" es la hora del pedido. */
const requestTime = () => Date.now();

const channelName = (c: string) => CHANNEL_LABEL[c] ?? (c === "other" ? "Otro canal" : c);

export default async function ConversacionesPage({ searchParams }: { searchParams: Promise<{ f?: string; lead?: string }> }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const now = requestTime();
  const askedLead = sp.lead && UUID.test(sp.lead) ? sp.lead : null;

  const [list, unsentQ, sendAps] = await Promise.all([
    supabase
      .from("messages")
      .select(`id,direction,status,body,created_at,sent_at,handled_at,conversations(channel,lead_id,leads(${LEAD_REF}))`)
      .in("status", ["sent", "received"])
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase
      .from("messages")
      .select("id,status,created_at,followup_number,conversations(lead_id)")
      .eq("direction", "outbound")
      .in("status", ["draft", "pending_approval"])
      .limit(1000),
    supabase.from("approvals").select("message_id,status").eq("kind", "send_message").is("consumed_at", null).in("status", ["pending", "approved"]),
  ]);

  const unsent = unsentRows(unsentQ.data ?? [], sendAps.data ?? []);
  const threads = buildThreads(list.data ?? [], unsent);
  const unanswered = threads.filter((t) => t.unanswered);
  const filter: ConvFilter = parseConvFilter(sp.f) ?? (unanswered.length ? "pendientes" : "todas");
  const shown = filter === "pendientes" ? unanswered : threads;
  // Sin `?lead=` se abre el primero; en celular, en cambio, se ve la lista.
  const selId = askedLead ?? shown[0]?.leadId ?? null;

  const [convs, lead, demo] = selId
    ? await Promise.all([
        supabase.from("conversations").select("channel,messages(id,direction,status,body,created_at,sent_at,handled_at,confirmed_at)").eq("lead_id", selId),
        supabase.from("leads").select("id,business_name,category,city,status").eq("id", selId).maybeSingle(),
        supabase.from("demos").select("id").eq("lead_id", selId).eq("status", "published").order("created_at", { ascending: false }).limit(1).maybeSingle(),
      ])
    : [null, null, null];

  const entries = threadEntries(convs?.data ?? []);
  const handled = handledAt(convs?.data ?? []);
  const sel = selId ? threads.find((t) => t.leadId === selId) : undefined;
  const own = sel?.ownReply ?? null;
  const selUnsent = !!selId && unsent.some((u) => u.lead_id === selId);
  const lastChannel = sel?.channel ?? "whatsapp";
  const selFailed = [convs, lead, demo].some((r) => r?.error) || !!unsentQ.error || !!sendAps.error;

  const options = [
    { key: "pendientes", label: "Para contestar", href: convHref("pendientes"), count: unanswered.length, tone: "resp" as const },
    { key: "todas", label: "Todas", href: convHref("todas"), count: threads.length },
  ];

  return (
    <>
      <div className={cn(askedLead && "max-lg:sr-only")}>
        <PageHeader
          title="Conversaciones"
          subtitle={
            <p>
              <strong className="font-semibold text-ink">
                {list.error
                  ? ""
                  : unanswered.length === 0
                  ? "Nadie espera respuesta."
                  : unanswered.length === 1
                    ? "1 prospecto espera respuesta."
                    : `${unanswered.length} prospectos esperan respuesta.`}
              </strong>{" "}
              Contestales desde la demo de cada uno y registrá acá lo que te respondan.
            </p>
          }
        />
      </div>

      {list.error ? (
        <p role="alert" className="rounded-control border border-danger-line bg-danger-bg px-4 py-3 text-sm font-semibold text-danger">
          No se pudieron cargar las conversaciones. Recargá la página.
        </p>
      ) : threads.length === 0 ? (
        <EmptyState
          title="Todavía no hay conversaciones"
          detail="Empiezan cuando se manda el primer mensaje desde una demo publicada, o cuando registrás una respuesta en la ficha de un prospecto."
        >
          <Link href="/aprobaciones?tab=mandar" className="inline-flex min-h-9 items-center text-sm font-semibold text-toldo underline underline-offset-3 max-md:min-h-11">
            Ver los mensajes para mandar
          </Link>
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(300px,380px)_minmax(0,1fr)]">
          {selId && (
            <a
              href="#hilo"
              className="sr-only focus-visible:not-sr-only focus-visible:inline-flex focus-visible:min-h-11 focus-visible:items-center focus-visible:justify-self-start focus-visible:rounded-control focus-visible:bg-action focus-visible:px-4 focus-visible:text-sm focus-visible:font-semibold max-lg:hidden lg:col-span-2"
            >
              Ir a la conversación elegida
            </a>
          )}
          <section aria-label="Lista de conversaciones" className={cn("grid gap-3", askedLead && "max-lg:hidden")}>
            <FilterBar label="Filtrar conversaciones" options={options} current={filter} />
            {shown.length === 0 ? (
              <EmptyState title="No hay respuestas para contestar" detail="Las demás conversaciones están en «Todas».">
                <Link href={convHref("todas")} className="inline-flex min-h-9 items-center text-sm font-semibold text-toldo underline underline-offset-3 max-md:min-h-11">
                  Ver todas
                </Link>
              </EmptyState>
            ) : (
              <ul className="divide-y divide-line overflow-auto rounded-frame border border-line bg-surface lg:max-h-[calc(100dvh-220px)]">
                {shown.map((t) => {
                  const current = t.leadId === selId;
                  return (
                    <li key={t.leadId}>
                      <Link
                        href={convHref(filter, t.leadId)}
                        scroll={false}
                        aria-current={current ? "true" : undefined}
                        className={cn(
                          "grid min-h-16 grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 px-4 py-3 hover:bg-sunk focus-visible:-outline-offset-2",
                          current && "lg:bg-[#f4f6f2] lg:shadow-[inset_3px_0_0_var(--color-ink)]",
                        )}
                      >
                        <span className="name-display truncate text-[17px] leading-tight">{t.name}</span>
                        <span className="text-xs text-ink-2 tabular-nums">{when(t.lastAt, now)}</span>
                        <span className="col-span-2 truncate text-[13px] text-ink-2">
                          {t.lastMine && <span className="font-semibold text-ink">Nosotros: </span>}
                          {excerpt(t.lastBody, 90)}
                        </span>
                        <span className="col-span-2 mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-2">
                          {t.unanswered && <ToneTag tone="resp">Respondió</ToneTag>}
                          {t.ownReply === "borrador" && t.unanswered && <ToneTag tone="prep">Respuesta en borrador</ToneTag>}
                          {t.ownReply === "firma" && <ToneTag tone="firma">Respuesta esperando tu firma</ToneTag>}
                          {t.ownReply === "firmada" && <ToneTag tone="listo">Respuesta firmada, falta que salga</ToneTag>}
                          <span>
                            {channelName(t.channel)} · {t.count === 1 ? "1 mensaje" : `${t.count} mensajes`}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            {(list.data?.length ?? 0) >= 1000 && (
              <p className="text-[13px] text-ink-2">Se leyeron los últimos 1000 mensajes: las conversaciones más viejas pueden no estar.</p>
            )}
          </section>

          {selId && (
            <section id="hilo" aria-labelledby="hilo-h" className={cn("panel grid gap-4 p-5 max-md:p-4 lg:sticky lg:top-20", !askedLead && "max-lg:hidden")}>
              <Link
                href={convHref(filter)}
                className="-mt-1 inline-flex min-h-11 items-center gap-1 justify-self-start text-[13px] text-ink-2 hover:text-ink hover:underline lg:hidden"
              >
                <ChevronLeft className="size-4" aria-hidden />
                Conversaciones
              </Link>
              {!lead?.data ? (
                <p role="alert" className="text-sm font-semibold text-danger">
                  {selFailed ? "No se pudo cargar la conversación. Recargá la página." : "No se encontró el prospecto."}
                </p>
              ) : (
                <>
                  <header className="flex flex-wrap items-start gap-x-4 gap-y-2">
                    <div className="min-w-0">
                      <h2 id="hilo-h" className="name-display text-[26px] leading-tight">
                        {lead.data.business_name}
                      </h2>
                      <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[13px] text-ink-2">
                        {leadMeta(lead.data.category, lead.data.city)}
                        <StatusBadge kind="lead" status={lead.data.status} />
                      </p>
                    </div>
                    <nav aria-label="Ir a" className="flex flex-wrap gap-x-4 md:ml-auto">
                      <Link
                        href={`/leads/${lead.data.id}?tab=conversacion`}
                        className="inline-flex min-h-8 items-center text-[13px] font-semibold text-toldo underline underline-offset-3 max-md:min-h-11"
                      >
                        Ver prospecto
                      </Link>
                      {demo?.data && (
                        <Link
                          href={`/demos/${demo.data.id}`}
                          className="inline-flex min-h-8 items-center text-[13px] font-semibold text-toldo underline underline-offset-3 max-md:min-h-11"
                        >
                          Ver demo
                        </Link>
                      )}
                    </nav>
                  </header>

                  {selFailed && (
                    <p role="alert" className="rounded-control border border-danger-line bg-danger-bg px-3 py-2 text-sm font-semibold text-danger">
                      No se pudo cargar parte de la conversación: recargá la página.
                    </p>
                  )}

                  {entries.length ? (
                    <div
                      role="region"
                      aria-label={`Mensajes con ${lead.data.business_name}`}
                      tabIndex={0}
                      // column-reverse: abre mostrando lo último sin JavaScript.
                      className="flex max-h-[min(520px,calc(100dvh-420px))] min-h-40 flex-col-reverse overflow-auto rounded-control border border-line bg-ground p-4 focus-visible:outline-2 focus-visible:outline-ink max-lg:max-h-none"
                    >
                      <Thread
                        them={lead.data.business_name}
                        messages={entries.map((m) => ({ id: m.id, direction: m.direction, body: m.body, when: when(m.at, now), channel: m.channel, unconfirmed: m.unconfirmed }))}
                      />
                    </div>
                  ) : (
                    <p className="text-sm text-ink-2">Todavía no hay mensajes enviados ni recibidos con este prospecto.</p>
                  )}

                  {handled && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-2">
                      <p>Le contestaste por fuera del panel {when(handled, now)}.</p>
                      <LeadActionButton action={undoReplyHandled.bind(null, lead.data.id)} label="Deshacer" variant="ghost" srLabel=" «contestada por fuera»" />
                    </div>
                  )}

                  {sel?.unanswered && own === "borrador" ? (
                    <NextAction
                      headingLevel={3}
                      emphasis="normal"
                      title="Terminar tu respuesta"
                      detail="Quedó en borrador en la demo. Terminala y pedí la firma: hasta que salga, sigue para contestar."
                    >
                      {demo?.data && (
                        <Link href={`/demos/${demo.data.id}`} className={buttonVariants({ variant: "default" })}>
                          Seguir la respuesta en la demo
                        </Link>
                      )}
                      <LeadActionButton action={markReplyHandled.bind(null, lead.data.id)} label="Ya le contesté por fuera" />
                    </NextAction>
                  ) : sel?.unanswered ? (
                    <NextAction headingLevel={3} emphasis="normal" title={`Contestarle a ${lead.data.business_name}`} detail={REPLY_HOW}>
                      {demo?.data ? (
                        <Link href={`/demos/${demo.data.id}`} className={buttonVariants({ variant: "default" })}>
                          Redactar la respuesta
                        </Link>
                      ) : (
                        <p className="basis-full text-sm text-ink-2">No tiene una demo publicada: sin ella no se puede mandar un mensaje desde el panel.</p>
                      )}
                      <LeadActionButton action={markReplyHandled.bind(null, lead.data.id)} label="Ya le contesté por fuera" />
                    </NextAction>
                  ) : own === "firma" ? (
                    <NextAction headingLevel={3} emphasis="normal" title="Tu respuesta espera tu firma" detail="Ya está redactada. Cuando la firmes, queda lista para mandar.">
                      <Link href="/aprobaciones?tab=mensajes" className={buttonVariants({ variant: "default" })}>
                        Firmarla en Aprobaciones
                      </Link>
                    </NextAction>
                  ) : own === "firmada" ? (
                    <NextAction
                      headingLevel={3}
                      emphasis="normal"
                      title="Tu respuesta está firmada: falta que salga"
                      detail="Mandala desde Aprobaciones: se abre la app con el texto y un link nuevo a la demo."
                    >
                      <Link href="/aprobaciones?tab=mandar" className={buttonVariants({ variant: "default" })}>
                        Mandarla desde Aprobaciones
                      </Link>
                    </NextAction>
                  ) : null}

                  {!sel?.unanswered && !own && selUnsent && (
                    <p className="text-[13px] text-ink-2">
                      Hay un mensaje nuestro sin mandar (borrador o esperando firma).{" "}
                      {demo?.data && (
                        <Link href={`/demos/${demo.data.id}`} className="font-semibold text-toldo underline underline-offset-3">
                          Verlo en la demo
                        </Link>
                      )}
                    </p>
                  )}

                  <div className="grid gap-3 border-t border-line pt-4">
                    <div>
                      <h3 className="text-[15px] font-bold">Registrar lo que respondió</h3>
                      <p className="text-[13px] text-ink-2">
                        Lo que te contestan por WhatsApp, mail o teléfono no llega solo: pegalo acá para que quede en la conversación.
                      </p>
                    </div>
                    <ReplyForm key={lead.data.id} action={registerReply.bind(null, lead.data.id)} defaultChannel={lastChannel} />
                  </div>
                </>
              )}
            </section>
          )}
        </div>
      )}
    </>
  );
}
