import { describe, expect, it } from "vitest";
import { DEMO_STEPS, buttonVariantFor, demoNextAction, leadNextAction, type ChannelState, type LeadInput } from "@/lib/ui/next-action";

describe("buttonVariantFor", () => {
  it("reserva el amarillo para las firmas", () => {
    expect(buttonVariantFor("firma")).toBe("firma");
    expect(buttonVariantFor("normal")).toBe("default");
    expect(buttonVariantFor("pasiva")).toBe("outline");
  });
});

describe("demoNextAction", () => {
  it("sigue el flujo de la demo paso a paso", () => {
    expect(demoNextAction({ status: "draft", hasDesign: false, reviewed: false })).toMatchObject({ key: "design", step: 0 });
    expect(demoNextAction({ status: "draft", hasDesign: true, reviewed: false })).toMatchObject({ key: "review", step: 1 });
    expect(demoNextAction({ status: "draft", hasDesign: true, reviewed: true })).toMatchObject({ key: "request_approval", step: 1 });
    expect(demoNextAction({ status: "pending_approval", hasDesign: true, reviewed: true })).toMatchObject({
      key: "approve",
      step: 2,
      emphasis: "firma",
    });
    expect(demoNextAction({ status: "approved", hasDesign: true, reviewed: true })).toMatchObject({ key: "publish", step: 3 });
  });

  it("con la demo publicada mira los mensajes", () => {
    const pub = (channels: ChannelState[]) =>
      demoNextAction({ status: "published", hasDesign: true, reviewed: true, channels });
    expect(pub([]).key).toBe("draft_message");
    expect(pub([{ status: null }, { status: null }]).key).toBe("draft_message");
    expect(pub([{ status: "draft" }]).key).toBe("request_send_approval");
    expect(pub([{ status: "pending_approval", approval: "pending" }])).toMatchObject({ key: "approve_message", emphasis: "firma" });
    expect(pub([{ status: "pending_approval", approval: "approved" }])).toMatchObject({ key: "send", emphasis: "firma" });
    expect(pub([{ status: "sent" }])).toMatchObject({ key: "await_reply", step: DEMO_STEPS.length, emphasis: "pasiva" });
    expect(pub([{ status: "sent", replied: true }])).toMatchObject({ key: "answer", step: DEMO_STEPS.length, emphasis: "normal" });
    // Con la respuesta ya en borrador, lo que sigue es ese borrador.
    expect(pub([{ status: "sent", replied: true }, { status: "draft" }]).key).toBe("request_send_approval");
  });

  it("prioriza mandar lo aprobado sobre lo demás", () => {
    const a = demoNextAction({
      status: "published",
      hasDesign: true,
      reviewed: true,
      channels: [{ status: "draft" }, { status: "pending_approval", approval: "approved" }],
    });
    expect(a.key).toBe("send");
  });

  it("un canal ya enviado no esconde el borrador del otro", () => {
    const a = demoNextAction({
      status: "published",
      hasDesign: true,
      reviewed: true,
      channels: [{ status: "sent" }, { status: "draft" }],
    });
    expect(a.key).toBe("request_send_approval");
  });

  it("queda fuera del flujo si venció o se revocó", () => {
    expect(demoNextAction({ status: "expired", hasDesign: true, reviewed: true })).toMatchObject({ key: "closed", step: null });
    expect(demoNextAction({ status: "revoked", hasDesign: true, reviewed: true }).key).toBe("closed");
  });

  it("solo usa firma en decisiones del admin: firmar, publicar y mandar lo firmado", () => {
    const firmas = ["approve", "publish", "approve_message", "send"];
    const all = [
      demoNextAction({ status: "draft", hasDesign: false, reviewed: false }),
      demoNextAction({ status: "draft", hasDesign: true, reviewed: true }),
      demoNextAction({ status: "approved", hasDesign: true, reviewed: true }),
      demoNextAction({ status: "published", hasDesign: true, reviewed: true, channels: [{ status: "draft" }] }),
    ];
    for (const a of all) expect(firmas.includes(a.key)).toBe(a.emphasis === "firma");
  });
});

describe("leadNextAction", () => {
  const lead = (o: Partial<LeadInput> = {}): LeadInput => ({
    status: "new",
    name: "Panadería Sol",
    hasContact: true,
    demos: [],
    lastMessage: null,
    projects: [],
    ...o,
  });

  it("sin demo propone crearla", () => {
    expect(leadNextAction(lead())).toMatchObject({ key: "create_demo", title: "Crear la demo a medida" });
  });

  it("si las demos anteriores vencieron propone una nueva", () => {
    const a = leadNextAction(lead({ demos: [{ status: "expired", hasDesign: true, reviewed: true }] }));
    expect(a).toMatchObject({ key: "create_demo", title: "Crear una demo nueva" });
  });

  it("delega en la demo activa más nueva y dice cuál", () => {
    const a = leadNextAction(
      lead({
        demos: [
          { status: "revoked", hasDesign: true, reviewed: true },
          { status: "pending_approval", hasDesign: true, reviewed: true },
        ],
      }),
    );
    expect(a).toMatchObject({ key: "approve", demoIndex: 1, emphasis: "firma" });
  });

  it("pide un contacto cuando no hay a quién mandarle la demo", () => {
    const a = leadNextAction(lead({ hasContact: false, demos: [{ status: "published", hasDesign: true, reviewed: true }] }));
    expect(a.key).toBe("add_contact");
  });

  it("una respuesta sin contestar gana sobre la demo", () => {
    const a = leadNextAction(
      lead({ status: "replied", lastMessage: "inbound", demos: [{ status: "published", hasDesign: true, reviewed: true }] }),
    );
    expect(a).toMatchObject({ key: "answer", title: "Contestarle a Panadería Sol" });
  });

  it("aprobar condiciones gana sobre todo lo demás", () => {
    const a = leadNextAction(
      lead({ status: "negotiating", lastMessage: "inbound", projects: [{ status: "proposal", terms: "pending" }] }),
    );
    expect(a).toMatchObject({ key: "approve_terms", emphasis: "firma" });
  });

  it("sigue la propuesta y el proyecto", () => {
    expect(leadNextAction(lead({ status: "negotiating" })).key).toBe("proposal");
    expect(leadNextAction(lead({ status: "negotiating", projects: [{ status: "proposal", terms: "none" }] })).key).toBe(
      "await_terms",
    );
    expect(leadNextAction(lead({ projects: [{ status: "proposal", terms: "approved" }] })).key).toBe("start_project");
    expect(leadNextAction(lead({ status: "won", projects: [{ status: "in_progress", terms: "none" }] })).key).toBe(
      "follow_project",
    );
  });

  it("ignora proyectos cancelados", () => {
    expect(leadNextAction(lead({ status: "negotiating", projects: [{ status: "cancelled", terms: "none" }] })).key).toBe(
      "proposal",
    );
  });

  it("no propone nada con el prospecto cerrado", () => {
    expect(leadNextAction(lead({ status: "lost", lastMessage: "inbound" }))).toMatchObject({ key: "closed_lead", emphasis: "pasiva" });
    expect(leadNextAction(lead({ status: "discarded" })).key).toBe("closed_lead");
  });
});
