import { describe, expect, it } from "vitest";
import { buildApprovalTabs, decisionsSummary, type ApprovalInput } from "@/lib/ui/approvals";
import { buildThreads, handledAt, threadEntries, type ConvMessageRow } from "@/lib/ui/conversations";
import { unanswered } from "@/lib/ui/demos";
import { toAnswer, waitingSince, type ThreadRow } from "@/lib/ui/nav";
import { statusText } from "@/lib/ui/status-tone";

const row = (o: Partial<ThreadRow>): ThreadRow => ({
  direction: "inbound",
  status: "received",
  created_at: "2026-11-20T10:00:00Z",
  sent_at: null,
  lead_id: "a",
  ...o,
});

describe("contestada por fuera", () => {
  it("deja de esperar respuesta desde que se marca", () => {
    const rows = [row({ direction: "outbound", status: "sent", created_at: "2026-11-19T10:00:00Z" }), row({ handled_at: "2026-11-21T10:00:00Z" })];
    expect(waitingSince(rows).size).toBe(0);
    expect(toAnswer(rows, []).size).toBe(0);
  });

  it("si escribe de nuevo después, vuelve a estar para contestar desde ese mensaje", () => {
    const rows = [row({ handled_at: "2026-11-21T10:00:00Z" }), row({ created_at: "2026-11-22T09:00:00Z" })];
    expect([...waitingSince(rows)]).toEqual([["a", "2026-11-22T09:00:00Z"]]);
  });

  it("sin marcar, sigue esperando", () => {
    expect([...toAnswer([row({})], [])]).toEqual(["a"]);
  });

  it("el hilo y el canal de la demo dicen lo mismo", () => {
    const conv = { channel: "whatsapp", lead_id: "a", leads: null };
    const msgs: ConvMessageRow[] = [
      { id: "1", direction: "outbound", status: "sent", body: "hola", created_at: "2026-11-19T10:00:00Z", sent_at: null, conversations: conv },
      { id: "2", direction: "inbound", status: "received", body: "gracias", created_at: "2026-11-20T10:00:00Z", sent_at: null, handled_at: "2026-11-21T10:00:00Z", conversations: conv },
    ];
    expect(buildThreads(msgs)[0]).toMatchObject({ unanswered: false, lastMine: false });
    expect(unanswered(msgs)).toBeUndefined();
    expect(unanswered(msgs.map((m) => ({ ...m, handled_at: null })))?.id).toBe("2");
  });

  it("muestra la marca solo mientras es lo último del hilo", () => {
    const base = { body: "x", sent_at: null };
    const handled = { id: "2", direction: "inbound", status: "received", created_at: "2026-11-20T10:00:00Z", handled_at: "2026-11-21T10:00:00Z", ...base };
    expect(handledAt([{ channel: "whatsapp", messages: [handled] }])).toBe("2026-11-21T10:00:00Z");
    const later = { id: "3", direction: "inbound", status: "received", created_at: "2026-11-22T10:00:00Z", ...base };
    expect(handledAt([{ channel: "whatsapp", messages: [handled, later] }])).toBeNull();
    const ours = { id: "4", direction: "outbound", status: "sent", created_at: "2026-11-22T10:00:00Z", ...base };
    expect(handledAt([{ channel: "email", messages: [ours] }, { channel: "whatsapp", messages: [handled] }])).toBeNull();
    expect(handledAt([{ channel: "whatsapp", messages: [{ ...handled, handled_at: null }] }])).toBeNull();
  });
});

describe("¿Salió?", () => {
  it("el hilo marca lo nuestro sin confirmar y deja afuera lo que no salió", () => {
    const m = { body: "x", created_at: "2026-11-20T10:00:00Z", sent_at: null };
    const e = threadEntries([
      {
        channel: "whatsapp",
        messages: [
          { id: "1", direction: "outbound", status: "sent", confirmed_at: null, ...m },
          { id: "2", direction: "outbound", status: "sent", confirmed_at: "2026-11-20T10:05:00Z", ...m },
          { id: "3", direction: "outbound", status: "failed", confirmed_at: null, ...m },
        ],
      },
    ]);
    expect(e.map((x) => [x.id, !!x.unconfirmed])).toEqual([
      ["1", true],
      ["2", false],
    ]);
  });

  it("lo mandado sin confirmar va primero en Mandar y cuenta como decisión", () => {
    const NOW = Date.parse("2026-11-25T15:00:00Z");
    const lead = { business_name: "Ficticio", category: "panadería", city: "Alta Gracia" };
    const conv = { channel: "whatsapp", lead_id: "l1", leads: lead };
    const input: ApprovalInput = {
      demos: [],
      approvals: [
        {
          kind: "send_message",
          status: "approved",
          demo_id: null,
          message_id: "m1",
          project_id: null,
          expires_at: "2026-11-26T15:00:00Z",
          requested_at: "2026-11-25T10:00:00Z",
          decided_at: "2026-11-25T11:00:00Z",
        },
      ],
      messages: [{ id: "m1", body: "hola", followup_number: null, created_at: "2026-11-25T09:00:00Z", conversations: conv }],
      published: [{ id: "d1", lead_id: "l1", custom_page: null }],
      projects: [],
      unconfirmed: [{ id: "m0", body: "antes", followup_number: null, created_at: "2026-11-24T09:00:00Z", sent_at: "2026-11-25T12:00:00Z", conversations: conv }],
    };
    const tabs = buildApprovalTabs(input, NOW);
    expect(tabs.mandar.map((r) => [r.id, !!r.unconfirmed])).toEqual([
      ["m0", true],
      ["m1", false],
    ]);
    expect(tabs.mandar[0]).toMatchObject({ deadline: null, href: "/demos/d1", what: "Primer mensaje · WhatsApp · marcado como enviado hoy 09:00" });
    expect(decisionsSummary(tabs)).toBe("2 decisiones te esperan, para publicar o mandar.");
  });

  it("lo que no salió tiene su nombre", () => {
    expect(statusText("message", "failed")).toBe("No salió");
  });
});
