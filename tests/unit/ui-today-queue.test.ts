import { describe, expect, it, vi } from "vitest";

// Sin páginas a medida registradas en el repo: una de prueba para el nombre y la miniatura.
vi.mock("@/components/demo/custom/metas", () => {
  const page = {
    key: "cafe-prueba-v1",
    business: "Café de Prueba",
    category: "cafetería",
    city: "Rosario",
    signature: {
      headingFont: "Fraunces",
      bodyFont: "Ledger",
      palette: { bg: "#f4efe6", ink: "#1f1b16", accent: "#a8481f" },
      hero: "object-centerpiece",
      heroNote: "Taza tallada en el centro.",
      motif: "vapor que sube con el scroll",
      sections: ["hero", "menu", "contact"],
      imagery: "generated",
    },
  };
  return { CUSTOM_PAGE_METAS: [page], customPageMeta: (k: string | null | undefined) => (k === page.key ? page : null) };
});
import { buildQueue, decisionCount, firstDeadlineLine, type QueueApproval, type QueueDemo, type QueueInput } from "@/lib/ui/today-queue";
import { groupQueue, when } from "@/lib/ui/today";

const NOW = Date.parse("2026-11-25T15:00:00Z");
const D = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString();
const lead = { business_name: "Bruma Café", category: "cafetería", city: "Villa General Belgrano" };

const demo = (o: Partial<QueueDemo>): QueueDemo => ({
  id: "d1",
  status: "draft",
  lead_id: "l1",
  custom_page: null,
  template: null,
  design_spec: null,
  content: {},
  created_at: iso(NOW - 3 * D),
  updated_at: iso(NOW - D),
  leads: lead,
  ...o,
});

const approval = (o: Partial<QueueApproval>): QueueApproval => ({
  kind: "publish_demo",
  status: "pending",
  demo_id: "d1",
  message_id: null,
  project_id: null,
  expires_at: iso(NOW + 2 * D + 3_600_000),
  requested_at: iso(NOW - 3_600_000),
  decided_at: null,
  ...o,
});

const empty: QueueInput = { demos: [], approvals: [], messages: [], published: [], replies: [], projects: [] };

describe("buildQueue", () => {
  it("una demo pendiente de aprobación es una firma con su plazo", () => {
    const [i] = buildQueue({ ...empty, demos: [demo({ status: "pending_approval", custom_page: "cafe-prueba-v1" })], approvals: [approval({})] }, NOW);
    expect(i).toMatchObject({
      key: "demo:d1",
      kind: "demo_firma",
      name: "Bruma Café",
      meta: "Cafetería · Villa General Belgrano",
      what: "Demo a medida",
      verb: "Firmar",
      when: { text: "vence en 2 días", urgent: false },
      thumb: "/demo-assets/custom/cafe-prueba-v1/thumb.jpg",
      shop: "borrador",
      href: "/demos/d1",
    });
  });

  it("sin aprobación vigente la firma figura vencida", () => {
    const [i] = buildQueue({ ...empty, demos: [demo({ status: "pending_approval", template: "cafe" })] }, NOW);
    expect(i.when).toEqual({ text: "venció", urgent: true });
    expect(i.what).toBe("Con plantilla");
  });

  it("los borradores se separan en diseñar, revisar y pedir firma", () => {
    const items = buildQueue(
      {
        ...empty,
        demos: [
          demo({ id: "a" }),
          demo({ id: "b", custom_page: "cafe-prueba-v1" }),
          demo({ id: "c", custom_page: "cafe-prueba-v1", content: { reviewed: true, businessName: "Bruma" } }),
        ],
      },
      NOW,
    );
    expect(items.map((i) => [i.key, i.kind, i.shop])).toEqual([
      ["demo:a", "demo_diseno", "vacia"],
      ["demo:b", "demo_revisar", "borrador"],
      ["demo:c", "demo_pedir", "borrador"],
    ]);
  });

  it("una demo aprobada queda para publicar con la firma vigente", () => {
    const [i] = buildQueue(
      { ...empty, demos: [demo({ status: "approved", custom_page: "x" })], approvals: [approval({ status: "approved", decided_at: iso(NOW - 3_600_000), expires_at: iso(NOW + 6 * D + 1) })] },
      NOW,
    );
    expect(i).toMatchObject({ kind: "demo_publicar", verb: "Publicar", when: { text: "firma vigente 6 días" } });
  });

  it("los mensajes necesitan la demo publicada del prospecto", () => {
    const msg = {
      id: "m1",
      body: "Hola, ¿cómo andan?\nSoy Tomás",
      followup_number: null,
      created_at: iso(NOW - D),
      conversations: { channel: "whatsapp", lead_id: "l1", leads: lead },
    };
    const ap = approval({ kind: "send_message", demo_id: null, message_id: "m1" });
    expect(buildQueue({ ...empty, messages: [msg], approvals: [ap] }, NOW)).toEqual([]);

    const pub = [{ id: "d9", lead_id: "l1", custom_page: "cafe-prueba-v1" }];
    const [firma] = buildQueue({ ...empty, messages: [msg], approvals: [ap], published: pub }, NOW);
    expect(firma).toMatchObject({ kind: "msg_firma", what: "Primer mensaje · WhatsApp", detail: "«Hola, ¿cómo andan?»", href: "/demos/d9", shop: "publicada" });

    const ok = approval({ kind: "send_message", demo_id: null, message_id: "m1", status: "approved", decided_at: iso(NOW - 3_600_000) });
    const [mandar] = buildQueue({ ...empty, messages: [msg], approvals: [ap, ok], published: pub }, NOW);
    expect(mandar.kind).toBe("msg_mandar");
  });

  it("un mensaje sin aprobación no entra", () => {
    const msg = { id: "m1", body: "x", followup_number: 1, created_at: iso(NOW), conversations: { channel: "email", lead_id: "l1", leads: lead } };
    expect(buildQueue({ ...empty, messages: [msg], published: [{ id: "d", lead_id: "l1", custom_page: null }] }, NOW)).toEqual([]);
  });

  it("respuestas y condiciones", () => {
    const items = buildQueue(
      {
        ...empty,
        replies: [{ leadId: "l2", channel: "email", body: "Me interesa", at: iso(NOW - 2 * 3_600_000), lead }],
        projects: [{ id: "p1", name: "Sitio", price_amount: 450, currency: "USD", lead_id: "l3", leads: lead }],
        approvals: [approval({ kind: "accept_terms", demo_id: null, project_id: "p1" })],
      },
      NOW,
    );
    expect(items.map((i) => [i.key, i.kind, i.shop])).toEqual([
      ["lead:l2", "respuesta", null],
      ["terms:p1", "terms_firma", null],
    ]);
    expect(items[0].what).toBe("Respondió · Email");
    // Se contesta desde Conversaciones, con el hilo abierto: no desde la ficha del prospecto.
    expect(items[0].href).toBe("/conversaciones?f=pendientes&lead=l2");
    expect(items[1].detail).toBe("Sitio · USD 450");
  });

  it("la respuesta redactada y pedida a firma sale de Para contestar y se nombra Respuesta", () => {
    const reply = { leadId: "l1", channel: "whatsapp", body: "¿Cuánto sale?", at: iso(NOW - 3 * 3_600_000), lead };
    const msg = (id: string, at: number, followup_number: number | null = null) => ({
      id,
      body: "Gracias",
      followup_number,
      created_at: iso(at),
      conversations: { channel: "whatsapp", lead_id: "l1", leads: lead },
    });
    const pub = [{ id: "d9", lead_id: "l1", custom_page: null }];
    const ap = approval({ kind: "send_message", demo_id: null, message_id: "m1" });
    const items = buildQueue({ ...empty, replies: [reply], messages: [msg("m1", NOW - 3_600_000)], approvals: [ap], published: pub }, NOW);
    expect(items.map((i) => [i.kind, i.what])).toEqual([["msg_firma", "Respuesta · WhatsApp"]]);
    expect(decisionCount(items)).toBe(1);

    // Un mensaje anterior a lo que escribió no lo contesta: la respuesta sigue pendiente.
    const before = buildQueue({ ...empty, replies: [reply], messages: [msg("m1", NOW - 5 * 3_600_000)], approvals: [ap], published: pub }, NOW);
    expect(before.map((i) => [i.kind, i.what])).toEqual([
      ["msg_firma", "Primer mensaje · WhatsApp"],
      ["respuesta", "Respondió · WhatsApp"],
    ]);
    // Un seguimiento programado sigue siendo seguimiento.
    const [f] = buildQueue({ ...empty, replies: [reply], messages: [msg("m1", NOW - 3_600_000, 2)], approvals: [ap], published: pub }, NOW);
    expect(f.what).toBe("Seguimiento 2 · WhatsApp");
  });

  it("lo mandado sin confirmar pide confirmar, en el grupo de mandar", () => {
    const sent = {
      id: "m7",
      body: "Hola",
      followup_number: null,
      created_at: iso(NOW - 2 * D),
      sent_at: iso(NOW - 3 * 3_600_000),
      conversations: { channel: "whatsapp", lead_id: "l1", leads: lead },
    };
    const pub = [{ id: "d9", lead_id: "l1", custom_page: "cafe-prueba-v1" }];
    const [i] = buildQueue({ ...empty, unconfirmed: [sent], published: pub }, NOW);
    expect(i).toMatchObject({ key: "msg:m7", kind: "msg_confirmar", verb: "Confirmar", what: "Primer mensaje · WhatsApp", href: "/demos/d9", shop: "publicada" });
    expect(i.when.text).toBe(when(sent.sent_at, NOW));
    expect(decisionCount([i])).toBe(1);
    expect(groupQueue([i], 5).map((g) => g.id)).toEqual(["mandar"]);

    // Sin demo publicada se confirma desde el hilo.
    const [sinDemo] = buildQueue({ ...empty, unconfirmed: [sent] }, NOW);
    expect(sinDemo.href).toBe("/conversaciones?f=todas&lead=l1");
  });
});

describe("resumen de la cola", () => {
  const items = buildQueue(
    {
      ...empty,
      demos: [demo({ id: "a" }), demo({ id: "d1", status: "pending_approval", custom_page: "x" })],
      approvals: [approval({})],
    },
    NOW,
  );

  it("preparar demos no cuenta como decisión", () => {
    expect(decisionCount(items)).toBe(1);
    expect(groupQueue(items, 5).map((g) => g.id)).toEqual(["firma", "preparar"]);
  });

  it("dice cuándo vence la primera firma", () => {
    expect(firstDeadlineLine(items)).toBe("La primera firma vence en 2 días.");
    expect(firstDeadlineLine([])).toBe("");
  });
});
