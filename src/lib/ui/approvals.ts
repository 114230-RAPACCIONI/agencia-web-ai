/**
 * La bandeja de Aprobaciones: qué va en cada pestaña y en qué orden. Puro: las consultas quedan
 * en la página y "ahora" llega de afuera.
 */
import { parseDemoContent } from "@/lib/demos/content";
import { SITE_TEXT, siteState } from "@/lib/demos/site";
import { deadline, leadMeta, messageWhat, when, type Deadline, type ShopState } from "./today";
import { convHref } from "./conversations";
import { demoThumb } from "./thumbs";
import { answersReply, demoKind, money, type PublishedDemo, type QueueApproval, type QueueDemo, type QueueMessage, type QueueProject } from "./today-queue";

export const APPROVAL_TABS = [
  { key: "demos", label: "Firmar demos" },
  { key: "publicar", label: "Publicar" },
  { key: "mensajes", label: "Firmar mensajes" },
  { key: "mandar", label: "Mandar" },
  { key: "condiciones", label: "Condiciones" },
  { key: "revisar", label: "Texto por revisar" },
] as const;

export type ApprovalTab = (typeof APPROVAL_TABS)[number]["key"];

const KEYS = new Set<string>(APPROVAL_TABS.map((t) => t.key));

export function parseApprovalTab(v: string | null | undefined): ApprovalTab | null {
  return v && KEYS.has(v) ? (v as ApprovalTab) : null;
}

export function approvalTabHref(tab: ApprovalTab): string {
  return `/aprobaciones?tab=${tab}`;
}

export type ApprovalRow = {
  /** Lo que se manda en la casilla de la tanda: el id, o `demo:mensaje` para los mensajes. */
  id: string;
  leadId: string;
  name: string;
  meta: string;
  /** Qué es y desde cuándo: "Demo a medida · pedida hoy 10:40". */
  what: string;
  /** La bajada de la demo o el proyecto con su precio. */
  detail?: string;
  /** El texto entero del mensaje: se firma leyéndolo. */
  body?: string;
  /** Canal del mensaje: "whatsapp" o "email". */
  channel?: string;
  deadline: Deadline | null;
  href: string;
  hrefLabel: string;
  thumb: string | null;
  shop: ShopState | null;
  demoId?: string;
  messageId?: string;
  projectId?: string;
  /** Mandado (se abrió la app) sin confirmar que salió: en Mandar, espera el "¿Salió?". */
  unconfirmed?: boolean;
  /** En Mandar: por qué el link de la demo todavía no anda. Sin esto se puede mandar. */
  offline?: string;
  sortAt: number;
};

export type ApprovalInput = {
  demos: readonly QueueDemo[];
  approvals: readonly QueueApproval[];
  messages: readonly QueueMessage[];
  published: readonly PublishedDemo[];
  projects: readonly QueueProject[];
  /** Lo que escribió cada prospecto, para nombrar como "Respuesta" el mensaje que le contesta. */
  inbound?: readonly { leadId: string; at: string }[];
  /** Mandados sin confirmar que salieron. */
  unconfirmed?: readonly (QueueMessage & { sent_at: string | null })[];
};

const t = (iso: string | null | undefined) => {
  const n = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(n) ? 0 : n;
};

function latest(list: readonly QueueApproval[], pred: (a: QueueApproval) => boolean): QueueApproval | undefined {
  return list.filter(pred).sort((a, b) => t(b.requested_at) - t(a.requested_at))[0];
}

/** Lo vencido va primero; después, lo que vence antes. */
const byDeadline = (a: ApprovalRow, b: ApprovalRow) => a.sortAt - b.sortAt;

/**
 * `approvalsFailed`: no se pudieron leer las aprobaciones. Una demo sin firma a la vista no se marca
 * como vencida, porque no se sabe.
 */
export function buildApprovalTabs(input: ApprovalInput, now: number, approvalsFailed = false): Record<ApprovalTab, ApprovalRow[]> {
  const missing = (verb: "venció" | "firma vencida"): Deadline | null => (approvalsFailed ? null : { text: verb, urgent: true });
  const noApproval = approvalsFailed ? "sin datos de la firma" : "sin firma vigente";
  const tabs: Record<ApprovalTab, ApprovalRow[]> = { demos: [], publicar: [], mensajes: [], mandar: [], condiciones: [], revisar: [] };
  const pubByLead = new Map(input.published.map((p) => [p.lead_id, p]));

  for (const d of input.demos) {
    const hasDesign = !!(d.custom_page || d.template || d.design_spec);
    const content = parseDemoContent(d.content);
    const base = {
      id: d.id,
      leadId: d.lead_id,
      demoId: d.id,
      name: d.leads?.business_name ?? "—",
      meta: leadMeta(d.leads?.category, d.leads?.city),
      detail: content.tagline || undefined,
      href: `/demos/${d.id}`,
      hrefLabel: "Ver la demo",
      thumb: demoThumb(d.custom_page, d.template),
      shop: (hasDesign ? "borrador" : "vacia") as ShopState,
    };
    if (d.status === "pending_approval") {
      const ap = latest(input.approvals, (a) => a.kind === "publish_demo" && a.demo_id === d.id && a.status === "pending");
      tabs.demos.push({
        ...base,
        what: `${demoKind(d)} · ${ap ? `pedida ${when(ap.requested_at, now)}` : noApproval}`,
        deadline: ap ? (deadline(ap.expires_at, now) ?? missing("venció")) : missing("venció"),
        sortAt: t(ap?.expires_at),
      });
    } else if (d.status === "approved") {
      const ap = latest(input.approvals, (a) => a.kind === "publish_demo" && a.demo_id === d.id && a.status === "approved");
      tabs.publicar.push({
        ...base,
        what: `${demoKind(d)} · ${ap?.decided_at ? `firmada ${when(ap.decided_at, now)}` : ap ? "firmada" : noApproval}`,
        deadline: ap ? (deadline(ap.expires_at, now, "vigente") ?? missing("firma vencida")) : missing("firma vencida"),
        sortAt: t(ap?.expires_at),
      });
    } else if (d.status === "draft" && hasDesign && !content.reviewed) {
      tabs.revisar.push({
        ...base,
        what: `${demoKind(d)} · preparada ${when(d.updated_at, now)}`,
        deadline: null,
        hrefLabel: "Revisar",
        sortAt: t(d.updated_at),
      });
    }
  }

  for (const m of input.messages) {
    const conv = m.conversations;
    if (!conv) continue;
    // El envío sale desde la demo publicada del mismo prospecto: sin ella no hay nada que firmar acá.
    const demo = pubByLead.get(conv.lead_id);
    if (!demo) continue;
    const approved = latest(input.approvals, (a) => a.kind === "send_message" && a.message_id === m.id && a.status === "approved");
    const pending = latest(input.approvals, (a) => a.kind === "send_message" && a.message_id === m.id && a.status === "pending");
    const ap = approved ?? pending;
    if (!ap) continue;
    const what = messageWhat(conv.channel, m.followup_number, answersReply(input.inbound ?? [], { ...m, lead_id: conv.lead_id }));
    const base = {
      leadId: conv.lead_id,
      demoId: demo.id,
      messageId: m.id,
      name: conv.leads?.business_name ?? "—",
      meta: leadMeta(conv.leads?.category, conv.leads?.city),
      body: m.body,
      channel: conv.channel,
      href: `/demos/${demo.id}`,
      hrefLabel: "Ver la demo",
      thumb: demoThumb(demo.custom_page, demo.template),
      shop: "publicada" as ShopState,
    };
    // Sin los datos del sitio no se sabe: el servidor lo vuelve a verificar al mandar.
    const site = demo.public_slug === undefined ? null : siteState({ status: "published", public_slug: demo.public_slug ?? null, live_slug: demo.live_slug ?? null, expires_at: demo.expires_at ?? null }, now);
    if (approved)
      tabs.mandar.push({
        ...base,
        ...(site && site !== "en_la_web" && { offline: SITE_TEXT[site].detail }),
        id: m.id,
        what: `${what} · ${approved.decided_at ? `firmado ${when(approved.decided_at, now)}` : "firmado"}`,
        deadline: deadline(approved.expires_at, now, "vigente") ?? { text: "firma vencida", urgent: true },
        sortAt: t(approved.expires_at),
      });
    else
      tabs.mensajes.push({
        ...base,
        id: `${demo.id}:${m.id}`,
        what: `${what} · pedido ${when(ap.requested_at, now)}`,
        deadline: deadline(ap.expires_at, now) ?? { text: "venció", urgent: true },
        sortAt: t(ap.expires_at),
      });
  }

  // Van primero en Mandar: lo más viejo sin confirmar es lo que más se puede haber olvidado.
  for (const m of input.unconfirmed ?? []) {
    const conv = m.conversations;
    if (!conv) continue;
    const demo = pubByLead.get(conv.lead_id);
    const what = messageWhat(conv.channel, m.followup_number, answersReply(input.inbound ?? [], { ...m, lead_id: conv.lead_id }));
    tabs.mandar.push({
      id: m.id,
      leadId: conv.lead_id,
      demoId: demo?.id,
      messageId: m.id,
      name: conv.leads?.business_name ?? "—",
      meta: leadMeta(conv.leads?.category, conv.leads?.city),
      what: `${what} · marcado como enviado ${when(m.sent_at ?? m.created_at, now)}`,
      body: m.body,
      channel: conv.channel,
      deadline: null,
      href: demo ? `/demos/${demo.id}` : convHref("todas", conv.lead_id),
      hrefLabel: demo ? "Ver la demo" : "Ver la conversación",
      thumb: demo ? demoThumb(demo.custom_page, demo.template) : null,
      shop: demo ? "publicada" : null,
      unconfirmed: true,
      sortAt: Number.MIN_SAFE_INTEGER + t(m.sent_at ?? m.created_at),
    });
  }

  for (const p of input.projects) {
    const ap = latest(input.approvals, (a) => a.kind === "accept_terms" && a.project_id === p.id && a.status === "pending");
    if (!ap) continue;
    const pub = pubByLead.get(p.lead_id);
    tabs.condiciones.push({
      id: p.id,
      projectId: p.id,
      leadId: p.lead_id,
      name: p.leads?.business_name ?? "—",
      meta: leadMeta(p.leads?.category, p.leads?.city),
      what: `Condiciones de la propuesta · pedidas ${when(ap.requested_at, now)}`,
      detail: `${p.name} · ${money(p.price_amount, p.currency)}`,
      deadline: deadline(ap.expires_at, now) ?? { text: "venció", urgent: true },
      href: `/leads/${p.lead_id}?tab=propuesta`,
      hrefLabel: "Ver la propuesta",
      thumb: pub ? demoThumb(pub.custom_page, pub.template) : null,
      shop: pub ? "publicada" : null,
      sortAt: t(ap.expires_at),
    });
  }

  for (const k of Object.keys(tabs) as ApprovalTab[]) tabs[k].sort(byDeadline);
  return tabs;
}

/** La pestaña que se abre sin `?tab=`: la primera que tiene algo. */
export function defaultApprovalTab(tabs: Record<ApprovalTab, readonly unknown[]>): ApprovalTab {
  return APPROVAL_TABS.find((t) => tabs[t.key].length > 0)?.key ?? "demos";
}

/**
 * "11 decisiones te esperan: 6 para firmar y 5 para publicar o mandar." El texto por revisar no es
 * una decisión (no se firma nada), así que no entra en la cuenta.
 */
export function decisionsSummary(tabs: Record<ApprovalTab, readonly unknown[]>): string {
  const firmar = tabs.demos.length + tabs.mensajes.length + tabs.condiciones.length;
  const salir = tabs.publicar.length + tabs.mandar.length;
  const n = firmar + salir;
  if (n === 0) return "Nada espera tu decisión.";
  const head = n === 1 ? "1 decisión te espera" : `${n} decisiones te esperan`;
  if (!firmar || !salir) return `${head}, ${firmar ? "para firmar" : "para publicar o mandar"}.`;
  return `${head}: ${firmar} para firmar y ${salir} para publicar o mandar.`;
}
