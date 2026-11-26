import Link from "next/link";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { SendCeiling } from "@/components/dashboard/send-ceiling";
import { Tabs } from "@/components/dashboard/tabs";
import { buttonVariants } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { APPROVAL_TABS, approvalTabHref, buildApprovalTabs, decisionsSummary, defaultApprovalTab, parseApprovalTab, type ApprovalTab } from "@/lib/ui/approvals";
import { sendCeiling, startOfToday } from "@/lib/ui/today";
import { bulkDecideDemos, bulkDecideMessages, bulkPublishDemos } from "./actions";
import { BulkForm } from "./bulk-form";
import { RowBody } from "./row";
import { SendList, TermsList } from "./row-actions";

const LEAD_REF = "business_name,category,city";
/** Lo mismo que acepta una tanda en `actions.ts`. */
const SHOWN = 50;

/** Componente de servidor: se arma una vez por pedido, así que "ahora" es la hora del pedido. */
const requestTime = () => Date.now();

const HINT: Record<ApprovalTab, string> = {
  demos: "Abrí cada demo antes de firmarla. Firmada queda lista para publicar; rechazada vuelve a borrador.",
  publicar: "Publicar activa la demo. El link para el negocio se arma recién al mandar el mensaje.",
  mensajes: "Leé el texto entero antes de firmar. Si después se edita, la firma deja de valer.",
  mandar: "Se mandan de a uno: queda como enviado y se abre WhatsApp o el mail con el texto y el link a la demo. Después confirmá si salió.",
  condiciones: "Sin las condiciones firmadas, la propuesta no puede pasar a En curso.",
  revisar: "Las preparó el piloto automático. Hay que leer y corregir el texto de cada una y marcarlo como revisado.",
};

const EMPTY: Record<ApprovalTab, string> = {
  demos: "No hay demos esperando tu firma",
  publicar: "No hay demos firmadas para publicar",
  mensajes: "No hay mensajes esperando tu firma",
  mandar: "No hay mensajes para mandar ni para confirmar",
  condiciones: "No hay condiciones esperando tu firma",
  revisar: "No hay demos con el texto por revisar",
};

export default async function AprobacionesPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { supabase } = await requireAdmin();
  const asked = parseApprovalTab((await searchParams).tab);
  const now = requestTime();

  const [demos, approvals, messages, settings, sentToday, unconfirmed] = await Promise.all([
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
    supabase.from("app_settings").select("outreach_paused").maybeSingle(),
    supabase.from("messages").select("id", { count: "exact", head: true }).eq("direction", "outbound").eq("status", "sent").gte("sent_at", startOfToday(now)),
    supabase
      .from("messages")
      .select(`id,body,followup_number,created_at,sent_at,conversations(channel,lead_id,leads(${LEAD_REF}))`)
      .eq("direction", "outbound")
      .eq("status", "sent")
      .is("confirmed_at", null)
      .order("sent_at")
      .limit(200),
  ]);

  const live = approvals.data ?? [];
  const termsIds = live.filter((a) => a.kind === "accept_terms" && a.status === "pending" && a.project_id).map((a) => a.project_id!);
  const sentMsgs = [...(messages.data ?? []), ...(unconfirmed.data ?? [])];
  const leadIds = [
    ...new Set([...sentMsgs.map((m) => m.conversations?.lead_id), ...live.filter((a) => a.kind === "accept_terms").map((a) => a.lead_id)]),
  ].filter((v): v is string => !!v);

  const msgLeads = [...new Set(sentMsgs.map((m) => m.conversations?.lead_id))].filter((v): v is string => !!v);
  const [published, projects, inbound] = await Promise.all([
    leadIds.length ? supabase.from("demos").select("id,lead_id,custom_page,template,public_slug,live_slug,expires_at").eq("status", "published").in("lead_id", leadIds) : null,
    termsIds.length ? supabase.from("projects").select(`id,name,price_amount,currency,lead_id,leads(${LEAD_REF})`).in("id", termsIds) : null,
    // Solo para nombrar "Respuesta" al mensaje que contesta: si falla, el mensaje se nombra como primero.
    msgLeads.length
      ? supabase.from("messages").select("created_at,sent_at,conversations!inner(lead_id)").eq("direction", "inbound").in("conversations.lead_id", msgLeads).limit(1000)
      : null,
  ]);

  const failed = [demos, approvals, messages, settings, published, projects, unconfirmed].some((r) => r?.error);
  // Sin poder leer el ajuste, se trata como pausado: nunca se ofrece mandar a ciegas.
  const paused = settings.error ? true : (settings.data?.outreach_paused ?? true);

  const tabs = buildApprovalTabs(
    {
      demos: demos.data ?? [],
      approvals: live,
      messages: messages.data ?? [],
      published: published?.data ?? [],
      projects: projects?.data ?? [],
      inbound: (inbound?.data ?? []).map((m) => ({ leadId: m.conversations.lead_id, at: m.sent_at ?? m.created_at })),
      unconfirmed: unconfirmed.data ?? [],
    },
    now,
    !!approvals.error,
  );
  const tab = asked ?? defaultApprovalTab(tabs);
  const rows = tabs[tab].slice(0, SHOWN);
  const decisions = tabs.demos.length + tabs.publicar.length + tabs.mensajes.length + tabs.mandar.length + tabs.condiciones.length;
  const nothing = decisions + tabs.revisar.length === 0;
  const empty = <EmptyState title={EMPTY[tab]} detail="Las demás pestañas pueden tener algo." />;

  return (
    <>
      <PageHeader
        title="Aprobaciones"
        subtitle={
          <p>
            <strong className="font-semibold text-ink">
              {decisionsSummary(tabs)}
            </strong>{" "}
            Nada sale sin tu firma, y la base la vuelve a verificar al publicar o mandar.
          </p>
        }
      >
        {paused && (
          <Link
            href="/ajustes"
            className="inline-flex min-h-8 items-center text-[13px] font-semibold text-urgent underline underline-offset-3 max-md:min-h-11"
          >
            Envíos pausados
          </Link>
        )}
      </PageHeader>

      {failed && (
        <p role="alert" className="mb-4 rounded-control border border-danger-line bg-danger-bg px-4 py-3 text-sm font-semibold text-danger">
          No se pudo cargar parte de la bandeja. Lo que ves puede estar incompleto: recargá la página.
        </p>
      )}

      {nothing && !failed ? (
        <EmptyState
          title="Nada espera tu decisión"
          detail="Cuando una demo, un mensaje o unas condiciones necesiten tu firma, aparecen acá."
        >
          <Link href="/" className={buttonVariants({ variant: "default" })}>
            Ir a Hoy
          </Link>
          <Link href="/demos" className={buttonVariants({ variant: "outline" })}>
            Ver demos
          </Link>
        </EmptyState>
      ) : (
        <>
          <Tabs
            label="Tipo de aprobación"
            scroll={false}
            current={tab}
            items={APPROVAL_TABS.map((t) => ({ key: t.key, label: t.label, href: approvalTabHref(t.key), count: tabs[t.key].length }))}
          />
          {tab === "mandar" ? (
            <div className="mb-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
              <p className="max-w-[80ch] text-sm text-ink-2">{HINT[tab]}</p>
              {!sentToday.error && <SendCeiling c={sendCeiling(sentToday.count ?? 0)} className="md:justify-items-end md:text-right" />}
            </div>
          ) : (
            <p className="mb-3 max-w-[80ch] text-sm text-ink-2">{HINT[tab]}</p>
          )}

          {tab === "mandar" && paused && rows.some((r) => !r.unconfirmed) && (
            <p className="mb-3 rounded-control border border-line bg-sunk px-4 py-3 text-sm">
              <strong className="font-semibold">Los envíos están pausados.</strong> Reanudalos en{" "}
              <Link href="/ajustes" className="font-semibold text-toldo underline underline-offset-3">
                Ajustes
              </Link>{" "}
              para poder mandar.
            </p>
          )}

          {tab === "demos" || tab === "mensajes" ? (
            <BulkForm
              key={tab}
              action={tab === "demos" ? bulkDecideDemos : bulkDecideMessages}
              legend={tab === "demos" ? "Demos esperando tu firma" : "Mensajes esperando tu firma"}
              noun={tab === "demos" ? ["demo", "demos", "f"] : ["mensaje", "mensajes", "m"]}
              buttons={
                tab === "demos"
                  ? [
                      { value: "approve", label: "Firmar", variant: "firma", done: ["firmada", "firmadas"] },
                      { value: "reject", label: "Rechazar", variant: "outline", done: ["rechazada: volvió a borrador", "rechazadas: volvieron a borrador"] },
                    ]
                  : [
                      { value: "approve", label: "Firmar", variant: "firma", done: ["firmado", "firmados"] },
                      { value: "reject", label: "Rechazar", variant: "outline", done: ["rechazado: volvió a borrador", "rechazados: volvieron a borrador"] },
                    ]
              }
              rows={rows.map((r) => ({ id: r.id, label: r.name, children: <RowBody row={r} /> }))}
              empty={empty}
            />
          ) : tab === "publicar" ? (
            <BulkForm
              key={tab}
              action={bulkPublishDemos}
              legend="Demos firmadas para publicar"
              noun={["demo", "demos", "f"]}
              buttons={[{ value: "publish", label: "Publicar", variant: "firma", done: ["publicada", "publicadas"] }]}
              rows={rows.map((r) => ({ id: r.id, label: r.name, children: <RowBody row={r} /> }))}
              empty={empty}
            />
          ) : tab === "mandar" ? (
            <SendList rows={rows} paused={paused} empty={empty} />
          ) : tab === "condiciones" ? (
            <TermsList rows={rows} empty={empty} />
          ) : rows.length === 0 ? (
            empty
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-frame border border-line bg-surface">
              {rows.map((r) => (
                <li key={r.id} className="pl-4">
                  <RowBody row={r} />
                </li>
              ))}
            </ul>
          )}

          {tabs[tab].length > SHOWN && (
            <p className="mt-3 text-[13px] text-ink-2">
              Se muestran las {SHOWN} que vencen antes de {tabs[tab].length}. Al decidirlas aparecen las demás.
            </p>
          )}
        </>
      )}
    </>
  );
}
