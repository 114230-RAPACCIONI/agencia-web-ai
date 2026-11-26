import { describe, expect, it } from "vitest";
import { buildThreads, convHref, parseConvFilter, threadEntries, type ConvMessageRow } from "@/lib/ui/conversations";

const lead = (name: string) => ({ business_name: name, category: "vivero", city: "Tandil", status: "contacted" });
const row = (o: Partial<ConvMessageRow> & { lead?: string }): ConvMessageRow => {
  const { lead: l = "a", ...rest } = o;
  return {
    id: Math.random().toString(36),
    direction: "outbound",
    status: "sent",
    body: "Hola",
    created_at: "2026-11-20T10:00:00Z",
    sent_at: null,
    conversations: { channel: "whatsapp", lead_id: l, leads: lead(`Negocio ${l}`) },
    ...rest,
  };
};

describe("buildThreads", () => {
  it("arma un hilo por prospecto con el último mensaje y lo más reciente primero", () => {
    const t = buildThreads([
      row({ lead: "a", created_at: "2026-11-20T10:00:00Z", body: "Primero" }),
      row({ lead: "a", direction: "inbound", status: "received", created_at: "2026-11-21T10:00:00Z", body: "¿Cuánto sale?" }),
      row({ lead: "b", created_at: "2026-11-22T10:00:00Z", body: "Hola b" }),
    ]);
    expect(t.map((x) => x.leadId)).toEqual(["b", "a"]);
    expect(t[1]).toMatchObject({ lastBody: "¿Cuánto sale?", lastMine: false, unanswered: true, count: 2, meta: "Vivero · Tandil" });
    expect(t[0]).toMatchObject({ lastMine: true, unanswered: false, count: 1 });
  });

  it("no cuenta borradores ni pendientes de firma", () => {
    const t = buildThreads([
      row({ lead: "a", direction: "inbound", status: "received", created_at: "2026-11-21T10:00:00Z" }),
      row({ lead: "a", status: "pending_approval", created_at: "2026-11-22T10:00:00Z", body: "Sin mandar" }),
      row({ lead: "c", status: "draft" }),
    ]);
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ unanswered: true, count: 1, lastMine: false });
  });

  it("usa la fecha de envío y, en el mismo instante, lo nuestro va último", () => {
    const t = buildThreads([
      row({ lead: "a", direction: "inbound", status: "received", created_at: "2026-11-21T10:00:00Z", sent_at: "2026-11-21T10:00:00Z" }),
      row({ lead: "a", created_at: "2026-11-19T10:00:00Z", sent_at: "2026-11-21T10:00:00Z", body: "Respuesta" }),
    ]);
    expect(t[0]).toMatchObject({ lastBody: "Respuesta", unanswered: false });
  });
  it("con la respuesta pedida a firma deja de estar para contestar y dice cómo va", () => {
    const rows = [
      row({ lead: "a", created_at: "2026-11-20T10:00:00Z" }),
      row({ lead: "a", direction: "inbound", status: "received", created_at: "2026-11-21T10:00:00Z" }),
    ];
    const firmada = buildThreads(rows, [{ lead_id: "a", status: "pending_approval", created_at: "2026-11-22T10:00:00Z", followup_number: null, approval: "approved" }]);
    expect(firmada[0]).toMatchObject({ unanswered: false, ownReply: "firmada" });
    const borrador = buildThreads(rows, [{ lead_id: "a", status: "draft", created_at: "2026-11-22T10:00:00Z", followup_number: null, approval: null }]);
    expect(borrador[0]).toMatchObject({ unanswered: true, ownReply: "borrador" });
    expect(buildThreads(rows)[0]).toMatchObject({ unanswered: true, ownReply: null });
  });
});

describe("filtros y links", () => {
  it("acepta solo los filtros conocidos", () => {
    expect(parseConvFilter("todas")).toBe("todas");
    expect(parseConvFilter("x")).toBeNull();
    expect(convHref("pendientes")).toBe("/conversaciones?f=pendientes");
    expect(convHref("todas", "abc")).toBe("/conversaciones?f=todas&lead=abc");
  });
});

describe("threadEntries", () => {
  it("junta los canales en orden y deja afuera lo que no salió", () => {
    const e = threadEntries([
      {
        channel: "whatsapp",
        messages: [
          { id: "1", direction: "outbound", status: "sent", body: "a", created_at: "2026-11-20T10:00:00Z", sent_at: null },
          { id: "2", direction: "outbound", status: "draft", body: "b", created_at: "2026-11-23T10:00:00Z", sent_at: null },
        ],
      },
      { channel: "other", messages: [{ id: "3", direction: "inbound", status: "received", body: "c", created_at: "2026-11-21T10:00:00Z", sent_at: null }] },
    ]);
    expect(e.map((m) => [m.id, m.channel, m.direction])).toEqual([
      ["1", "WhatsApp", "outbound"],
      ["3", "Otro", "inbound"],
    ]);
  });
});
