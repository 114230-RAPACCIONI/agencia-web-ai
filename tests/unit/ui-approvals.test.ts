import { describe, expect, it } from "vitest";
import { APPROVAL_TABS, approvalTabHref, buildApprovalTabs, decisionsSummary, defaultApprovalTab, parseApprovalTab, type ApprovalInput, type ApprovalTab } from "@/lib/ui/approvals";
import type { QueueApproval, QueueDemo } from "@/lib/ui/today-queue";

const NOW = Date.parse("2026-11-25T15:00:00Z");
const H = 3_600_000;
const iso = (ms: number) => new Date(ms).toISOString();
const lead = { business_name: "Ficticio", category: "panadería", city: "Alta Gracia" };

const demo = (o: Partial<QueueDemo>): QueueDemo => ({
  id: "d1",
  status: "pending_approval",
  lead_id: "l1",
  custom_page: null,
  template: "cafeteria",
  design_spec: null,
  content: { reviewed: true, tagline: "Pan de masa madre" },
  created_at: iso(NOW - 48 * H),
  updated_at: iso(NOW - 2 * H),
  leads: lead,
  ...o,
});

const ap = (o: Partial<QueueApproval>): QueueApproval => ({
  kind: "publish_demo",
  status: "pending",
  demo_id: "d1",
  message_id: null,
  project_id: null,
  expires_at: iso(NOW + 72 * H),
  requested_at: iso(NOW - H),
  decided_at: null,
  ...o,
});

const empty: ApprovalInput = { demos: [], approvals: [], messages: [], published: [], projects: [] };

describe("parseApprovalTab", () => {
  it("acepta solo las pestañas conocidas", () => {
    expect(parseApprovalTab("mandar")).toBe("mandar");
    expect(parseApprovalTab("otra")).toBeNull();
    expect(parseApprovalTab(undefined)).toBeNull();
    expect(approvalTabHref("condiciones")).toBe("/aprobaciones?tab=condiciones");
  });
});

describe("buildApprovalTabs", () => {
  it("separa las demos por lo que falta: firmar, publicar o revisar", () => {
    const tabs = buildApprovalTabs(
      {
        ...empty,
        demos: [
          demo({ id: "a" }),
          demo({ id: "b", status: "approved" }),
          demo({ id: "c", status: "draft", content: { reviewed: false } }),
          demo({ id: "d", status: "draft", content: { reviewed: true } }),
          demo({ id: "e", status: "draft", template: null, content: { reviewed: false } }),
        ],
        approvals: [ap({ demo_id: "a" }), ap({ demo_id: "b", status: "approved", decided_at: iso(NOW - H), expires_at: iso(NOW + 5 * 24 * H) })],
      },
      NOW,
    );
    expect(tabs.demos.map((r) => r.id)).toEqual(["a"]);
    expect(tabs.demos[0]).toMatchObject({ detail: "Pan de masa madre", deadline: { text: "vence en 3 días", urgent: false } });
    expect(tabs.publicar.map((r) => r.id)).toEqual(["b"]);
    expect(tabs.publicar[0].deadline?.text).toBe("firma vigente 5 días");
    // La revisada espera que se pida la firma, y la que no tiene diseño todavía no se puede revisar.
    expect(tabs.revisar.map((r) => r.id)).toEqual(["c"]);
  });

  it("marca como vencida la demo sin firma vigente y la pone primera", () => {
    const tabs = buildApprovalTabs(
      { ...empty, demos: [demo({ id: "a" }), demo({ id: "b" })], approvals: [ap({ demo_id: "a" })] },
      NOW,
    );
    expect(tabs.demos.map((r) => r.id)).toEqual(["b", "a"]);
    expect(tabs.demos[0]).toMatchObject({ deadline: { text: "venció", urgent: true } });
    expect(tabs.demos[0].what).toContain("sin firma vigente");
  });

  it("si no se pudieron leer las aprobaciones, no da nada por vencido", () => {
    const tabs = buildApprovalTabs({ ...empty, demos: [demo({ id: "a" }), demo({ id: "b", status: "approved" })] }, NOW, true);
    expect(tabs.demos[0]).toMatchObject({ deadline: null });
    expect(tabs.demos[0].what).toContain("sin datos de la firma");
    expect(tabs.publicar[0]).toMatchObject({ deadline: null });
  });

  it("los mensajes necesitan la demo publicada y van con el texto entero", () => {
    const conv = (lead_id: string) => ({ channel: "whatsapp", lead_id, leads: lead });
    const msg = (id: string, lead_id: string) => ({ id, body: "Hola\nSoy Tomás: {{LINK}}", followup_number: null, created_at: iso(NOW), conversations: conv(lead_id) });
    const tabs = buildApprovalTabs(
      {
        ...empty,
        messages: [msg("m1", "l1"), msg("m2", "l1"), msg("m3", "l2"), msg("m4", "l1")],
        published: [{ id: "pub", lead_id: "l1", custom_page: null }],
        approvals: [
          ap({ kind: "send_message", demo_id: null, message_id: "m1" }),
          ap({ kind: "send_message", demo_id: null, message_id: "m2", status: "approved", decided_at: iso(NOW - H) }),
          ap({ kind: "send_message", demo_id: null, message_id: "m3" }),
        ],
      },
      NOW,
    );
    expect(tabs.mensajes.map((r) => r.id)).toEqual(["pub:m1"]);
    expect(tabs.mensajes[0]).toMatchObject({ body: "Hola\nSoy Tomás: {{LINK}}", demoId: "pub", messageId: "m1", shop: "publicada" });
    expect(tabs.mensajes[0].what).toMatch(/^Primer mensaje · WhatsApp · pedido/);
    expect(tabs.mandar.map((r) => r.id)).toEqual(["m2"]);
    // m3 no tiene demo publicada y m4 no tiene aprobación.

    const replied = buildApprovalTabs(
      {
        ...empty,
        messages: [msg("m1", "l1")],
        published: [{ id: "pub", lead_id: "l1", custom_page: null }],
        approvals: [ap({ kind: "send_message", demo_id: null, message_id: "m1" })],
        inbound: [{ leadId: "l1", at: iso(NOW - H) }],
      },
      NOW,
    );
    expect(replied.mensajes[0].what).toMatch(/^Respuesta · WhatsApp · pedido/);
  });

  it("las condiciones llevan el proyecto, el precio y el link a la propuesta", () => {
    const tabs = buildApprovalTabs(
      {
        ...empty,
        projects: [
          { id: "p1", name: "Sitio con turnos", price_amount: 450, currency: "USD", lead_id: "l1", leads: lead },
          { id: "p2", name: "Sin pedir", price_amount: null, currency: null, lead_id: "l2", leads: lead },
        ],
        approvals: [ap({ kind: "accept_terms", demo_id: null, project_id: "p1", expires_at: iso(NOW + 5 * H) })],
      },
      NOW,
    );
    expect(tabs.condiciones).toHaveLength(1);
    expect(tabs.condiciones[0]).toMatchObject({
      id: "p1",
      detail: "Sitio con turnos · USD 450",
      href: "/leads/l1?tab=propuesta",
      deadline: { text: "vence en 5 h", urgent: true },
    });
  });
});

describe("defaultApprovalTab", () => {
  it("abre la primera pestaña con algo, o Firmar demos si no hay nada", () => {
    const none = { demos: [], publicar: [], mensajes: [], mandar: [], condiciones: [], revisar: [] };
    expect(defaultApprovalTab(none)).toBe("demos");
    expect(defaultApprovalTab({ ...none, mandar: [1], revisar: [1] })).toBe("mandar");
  });
});

describe("decisionsSummary", () => {
  const tabs = (o: Partial<Record<ApprovalTab, number>>) =>
    Object.fromEntries(APPROVAL_TABS.map((t) => [t.key, Array.from({ length: o[t.key] ?? 0 })])) as Record<ApprovalTab, unknown[]>;
  it("separa lo que se firma de lo que sale y deja afuera el texto por revisar", () => {
    expect(decisionsSummary(tabs({ demos: 4, mensajes: 1, condiciones: 1, publicar: 2, mandar: 3, revisar: 11 }))).toBe(
      "11 decisiones te esperan: 6 para firmar y 5 para publicar o mandar.",
    );
    expect(decisionsSummary(tabs({ mandar: 1 }))).toBe("1 decisión te espera, para publicar o mandar.");
    expect(decisionsSummary(tabs({ demos: 2 }))).toBe("2 decisiones te esperan, para firmar.");
    expect(decisionsSummary(tabs({ revisar: 3 }))).toBe("Nada espera tu decisión.");
  });
});
