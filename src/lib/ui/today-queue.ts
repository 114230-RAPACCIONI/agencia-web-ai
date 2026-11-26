/**
 * Arma la cola de Hoy con lo que devuelve la base: demos, aprobaciones vigentes, mensajes,
 * respuestas sin contestar y condiciones. Puro: las consultas quedan en la página.
 */
import { parseDemoContent } from "@/lib/demos/content";
import {
  CHANNEL_LABEL,
  deadline,
  excerpt,
  leadMeta,
  messageWhat,
  when,
  type Deadline,
  type QueueItem,
  type ShopState,
} from "./today";
import { convHref } from "./conversations";
import { demoThumb } from "./thumbs";

export type LeadRef = { business_name: string; category: string | null; city: string | null } | null;

export type QueueDemo = {
  id: string;
  status: string;
  lead_id: string;
  custom_page: string | null;
  template: string | null;
  design_spec: unknown;
  content: unknown;
  created_at: string;
  updated_at: string;
  leads: LeadRef;
};

/** Aprobaciones sin consumir (pendientes o dadas). */
export type QueueApproval = {
  kind: string;
  status: string;
  demo_id: string | null;
  message_id: string | null;
  project_id: string | null;
  expires_at: string;
  requested_at: string;
  decided_at: string | null;
};

export type QueueMessage = {
  id: string;
  body: string;
  followup_number: number | null;
  created_at: string;
  conversations: { channel: string; lead_id: string; leads: LeadRef } | null;
};

/** Última respuesta de un prospecto al que todavía no se le contestó. */
export type QueueReply = { leadId: string; channel: string; body: string; at: string; lead: LeadRef };

export type QueueProject = {
  id: string;
  name: string;
  price_amount: number | null;
  currency: string | null;
  lead_id: string;
  leads: LeadRef;
};

export type PublishedDemo = {
  id: string;
  lead_id: string;
  custom_page: string | null;
  template?: string | null;
  /** Para saber si su link ya anda (ver `siteState`). */
  public_slug?: string | null;
  live_slug?: string | null;
  expires_at?: string | null;
};

export type QueueInput = {
  demos: readonly QueueDemo[];
  approvals: readonly QueueApproval[];
  messages: readonly QueueMessage[];
  published: readonly PublishedDemo[];
  replies: readonly QueueReply[];
  projects: readonly QueueProject[];
  /** Mandados sin confirmar que salieron. */
  unconfirmed?: readonly (QueueMessage & { sent_at: string | null })[];
};

const t = (iso: string | null | undefined) => {
  const n = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(n) ? 0 : n;
};

const past = (iso: string | null | undefined, now: number): Deadline => ({ text: when(iso, now), urgent: false });

/** La aprobación más reciente de ese tipo, ese objeto y ese estado. */
function latest(list: readonly QueueApproval[], pred: (a: QueueApproval) => boolean): QueueApproval | undefined {
  return list.filter(pred).sort((a, b) => t(b.requested_at) - t(a.requested_at))[0];
}

export function demoKind(d: Pick<QueueDemo, "custom_page" | "template" | "design_spec">): string {
  if (d.custom_page) return "Demo a medida";
  // Las plantillas quedaron como ejemplos internos: una demo así no es la que se ofrece.
  if (d.template) return "Con plantilla";
  if (d.design_spec) return "Demo generada";
  return "Demo a medida";
}

export const money = (amount: number | null, currency: string | null) =>
  amount == null ? "sin precio" : `${currency ?? ""} ${new Intl.NumberFormat("es-AR").format(amount)}`.trim();

/**
 * Un mensaje nuestro que no es seguimiento y se redactó después de que el prospecto escribió es una
 * respuesta. `inbound`: lo que escribió cada prospecto (alcanza con lo que sigue sin contestar).
 */
export function answersReply(
  inbound: readonly { leadId: string; at: string }[],
  m: { lead_id: string; created_at: string; followup_number: number | null },
): boolean {
  return !m.followup_number && inbound.some((r) => r.leadId === m.lead_id && t(r.at) <= t(m.created_at));
}

export function buildQueue(input: QueueInput, now: number): QueueItem[] {
  const out: QueueItem[] = [];
  const pubByLead = new Map(input.published.map((p) => [p.lead_id, p]));
  const shopOf = (leadId: string) => {
    const p = pubByLead.get(leadId);
    return { thumb: p ? demoThumb(p.custom_page, p.template) : null, shop: p ? ("publicada" as ShopState) : null };
  };

  for (const d of input.demos) {
    const lead = { leadId: d.lead_id, name: d.leads?.business_name ?? "—", meta: leadMeta(d.leads?.category, d.leads?.city) };
    const hasDesign = !!(d.custom_page || d.template || d.design_spec);
    const base = {
      ...lead,
      key: `demo:${d.id}`,
      what: demoKind(d),
      href: `/demos/${d.id}`,
      thumb: demoThumb(d.custom_page, d.template),
      shop: (hasDesign ? "borrador" : "vacia") as ShopState,
    };
    if (d.status === "pending_approval") {
      const ap = latest(input.approvals, (a) => a.kind === "publish_demo" && a.demo_id === d.id && a.status === "pending");
      out.push({
        ...base,
        kind: "demo_firma",
        detail: ap ? `Firma pedida ${when(ap.requested_at, now)}` : "Sin aprobación vigente",
        tag: { tone: "firma", text: "Esperando firma" },
        when: deadline(ap?.expires_at, now) ?? { text: "venció", urgent: true },
        verb: "Firmar",
        sortAt: t(ap?.expires_at),
      });
    } else if (d.status === "approved") {
      const ap = latest(input.approvals, (a) => a.kind === "publish_demo" && a.demo_id === d.id && a.status === "approved");
      out.push({
        ...base,
        kind: "demo_publicar",
        detail: ap?.decided_at ? `Firmada ${when(ap.decided_at, now)}` : "Firmada",
        tag: { tone: "listo", text: "Aprobada" },
        when: deadline(ap?.expires_at, now, "vigente") ?? { text: "firma vencida", urgent: true },
        verb: "Publicar",
        sortAt: t(ap?.expires_at),
      });
    } else if (d.status === "draft") {
      const reviewed = parseDemoContent(d.content).reviewed;
      if (!hasDesign)
        out.push({
          ...base,
          kind: "demo_diseno",
          detail: "Resumen para diseñar listo",
          tag: { tone: "prep", text: "Sin diseño" },
          when: past(d.created_at, now),
          verb: "Ver resumen",
          sortAt: t(d.created_at),
        });
      else if (!reviewed)
        out.push({
          ...base,
          kind: "demo_revisar",
          detail: "Texto por revisar",
          tag: { tone: "prep", text: "Para revisar" },
          when: past(d.updated_at, now),
          verb: "Revisar",
          sortAt: t(d.updated_at),
        });
      else
        out.push({
          ...base,
          kind: "demo_pedir",
          detail: `Contenido revisado ${when(d.updated_at, now)}`,
          tag: { tone: "prep", text: "Revisada" },
          when: past(d.updated_at, now),
          verb: "Pedir firma",
          sortAt: t(d.updated_at),
        });
    }
  }

  // Con la respuesta ya redactada y pedida a firma, la decisión pasa a esa firma: no se cuenta dos veces.
  const answered = new Set<string>();
  for (const m of input.messages) {
    const conv = m.conversations;
    if (!conv) continue;
    // El envío sale desde la demo publicada del mismo prospecto: sin ella no hay nada que firmar acá.
    const demo = pubByLead.get(conv.lead_id);
    if (!demo) continue;
    const pending = latest(input.approvals, (a) => a.kind === "send_message" && a.message_id === m.id && a.status === "pending");
    const approved = latest(input.approvals, (a) => a.kind === "send_message" && a.message_id === m.id && a.status === "approved");
    const ap = approved ?? pending;
    if (!ap) continue;
    const reply = answersReply(input.replies, { ...m, lead_id: conv.lead_id });
    if (reply) answered.add(conv.lead_id);
    const base = {
      key: `msg:${m.id}`,
      leadId: conv.lead_id,
      name: conv.leads?.business_name ?? "—",
      meta: leadMeta(conv.leads?.category, conv.leads?.city),
      what: messageWhat(conv.channel, m.followup_number, reply),
      href: `/demos/${demo.id}`,
      ...shopOf(conv.lead_id),
    };
    if (approved)
      out.push({
        ...base,
        kind: "msg_mandar",
        detail: approved.decided_at ? `Firmado ${when(approved.decided_at, now)}` : "Firmado",
        tag: { tone: "listo", text: "Aprobado" },
        when: deadline(approved.expires_at, now, "vigente") ?? { text: "firma vencida", urgent: true },
        verb: "Mandar",
        sortAt: t(approved.expires_at),
      });
    else
      out.push({
        ...base,
        kind: "msg_firma",
        detail: excerpt(m.body),
        tag: { tone: "firma", text: "Esperando firma" },
        when: deadline(ap.expires_at, now) ?? { text: "venció", urgent: true },
        verb: "Firmar",
        sortAt: t(ap.expires_at),
      });
  }

  for (const m of input.unconfirmed ?? []) {
    const conv = m.conversations;
    if (!conv) continue;
    const demo = pubByLead.get(conv.lead_id);
    out.push({
      key: `msg:${m.id}`,
      kind: "msg_confirmar",
      leadId: conv.lead_id,
      name: conv.leads?.business_name ?? "—",
      meta: leadMeta(conv.leads?.category, conv.leads?.city),
      what: messageWhat(conv.channel, m.followup_number, answersReply(input.replies, { ...m, lead_id: conv.lead_id })),
      detail: "Marcado como enviado, sin confirmar",
      tag: { tone: "listo", text: "¿Salió?" },
      when: past(m.sent_at ?? m.created_at, now),
      verb: "Confirmar",
      sortAt: t(m.sent_at ?? m.created_at),
      href: demo ? `/demos/${demo.id}` : convHref("todas", conv.lead_id),
      ...shopOf(conv.lead_id),
    });
  }

  for (const r of input.replies) {
    if (answered.has(r.leadId)) continue;
    out.push({
      key: `lead:${r.leadId}`,
      kind: "respuesta",
      leadId: r.leadId,
      name: r.lead?.business_name ?? "—",
      meta: leadMeta(r.lead?.category, r.lead?.city),
      what: `Respondió · ${CHANNEL_LABEL[r.channel] ?? r.channel}`,
      detail: excerpt(r.body),
      tag: { tone: "resp", text: "Respondió" },
      when: past(r.at, now),
      verb: "Contestar",
      sortAt: t(r.at),
      href: convHref("pendientes", r.leadId),
      ...shopOf(r.leadId),
    });
  }

  for (const p of input.projects) {
    const ap = latest(input.approvals, (a) => a.kind === "accept_terms" && a.project_id === p.id && a.status === "pending");
    if (!ap) continue;
    out.push({
      key: `terms:${p.id}`,
      kind: "terms_firma",
      leadId: p.lead_id,
      name: p.leads?.business_name ?? "—",
      meta: leadMeta(p.leads?.category, p.leads?.city),
      what: "Condiciones de la propuesta",
      detail: `${p.name} · ${money(p.price_amount, p.currency)}`,
      tag: { tone: "firma", text: "Esperando firma" },
      when: deadline(ap.expires_at, now) ?? { text: "venció", urgent: true },
      verb: "Firmar",
      sortAt: t(ap.expires_at),
      href: `/leads/${p.lead_id}`,
      ...shopOf(p.lead_id),
    });
  }

  return out;
}

/** Lo que cuenta como decisión del día: firmas, respuestas y envíos. Preparar demos no. */
export function decisionCount(items: readonly QueueItem[]): number {
  return items.filter((i) => !i.kind.startsWith("demo_") || i.kind === "demo_firma" || i.kind === "demo_publicar").length;
}

/** "La primera firma vence en 2 días." o nada. */
export function firstDeadlineLine(items: readonly QueueItem[]): string {
  const firmas = items.filter((i) => i.kind.endsWith("_firma")).sort((a, b) => a.sortAt - b.sortAt);
  const first = firmas[0];
  if (!first) return "";
  if (first.when.text === "venció") return "Hay una firma vencida.";
  return `La primera firma ${first.when.text}.`;
}
