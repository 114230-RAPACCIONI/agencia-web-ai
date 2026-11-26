import { describe, expect, it } from "vitest";
import { NAV, countLabel, isActive, ownReplies, toAnswer, unansweredLeads, unsentRows, waitingSince, type ThreadRow, type UnsentRow } from "@/lib/ui/nav";

describe("isActive", () => {
  it("marca Hoy solo en la raíz", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/leads", "/")).toBe(false);
  });

  it("marca la sección en sus subrutas", () => {
    expect(isActive("/leads", "/leads")).toBe(true);
    expect(isActive("/leads/123", "/leads")).toBe(true);
    expect(isActive("/leads/search", "/leads")).toBe(true);
  });

  it("no confunde prefijos parecidos", () => {
    expect(isActive("/demos-viejas", "/demos")).toBe(false);
    expect(isActive("/aprobacionesx", "/aprobaciones")).toBe(false);
  });
});

describe("NAV", () => {
  it("tiene un contador para aprobaciones y otro para conversaciones", () => {
    expect(NAV.filter((i) => i.count).map((i) => i.count)).toEqual(["approvals", "conversations"]);
  });

  it("empieza por Hoy", () => {
    expect(NAV[0]).toMatchObject({ label: "Hoy", href: "/" });
  });
});

describe("unansweredLeads", () => {
  const row = (o: Partial<ThreadRow>): ThreadRow => ({
    direction: "outbound",
    status: "sent",
    created_at: "2026-11-20T10:00:00Z",
    sent_at: null,
    lead_id: "a",
    ...o,
  });

  it("cuenta a quien respondió después de nuestro último mensaje", () => {
    const s = unansweredLeads([
      row({ lead_id: "a", created_at: "2026-11-20T10:00:00Z" }),
      row({ lead_id: "a", direction: "inbound", status: "received", created_at: "2026-11-21T10:00:00Z" }),
    ]);
    expect([...s]).toEqual(["a"]);
  });

  it("no cuenta si ya le contestamos", () => {
    const s = unansweredLeads([
      row({ lead_id: "a", direction: "inbound", status: "received", created_at: "2026-11-21T10:00:00Z" }),
      row({ lead_id: "a", created_at: "2026-11-22T10:00:00Z" }),
    ]);
    expect(s.size).toBe(0);
  });

  it("usa la fecha de envío antes que la de creación", () => {
    const s = unansweredLeads([
      row({ lead_id: "a", created_at: "2026-11-19T10:00:00Z", sent_at: "2026-11-23T10:00:00Z" }),
      row({ lead_id: "a", direction: "inbound", status: "received", created_at: "2026-11-22T10:00:00Z" }),
    ]);
    expect(s.size).toBe(0);
  });

  it("ignora borradores y pendientes, y filas sin prospecto", () => {
    const s = unansweredLeads([
      row({ lead_id: "a", direction: "inbound", status: "received", created_at: "2026-11-21T10:00:00Z" }),
      row({ lead_id: "a", status: "pending_approval", created_at: "2026-11-22T10:00:00Z" }),
      row({ lead_id: "a", status: "draft", created_at: "2026-11-23T10:00:00Z" }),
      row({ lead_id: null, direction: "inbound", status: "received" }),
    ]);
    expect([...s]).toEqual(["a"]);
  });

  it("separa por prospecto", () => {
    const s = unansweredLeads([
      row({ lead_id: "a", direction: "inbound", status: "received" }),
      row({ lead_id: "b" }),
      row({ lead_id: "c", direction: "inbound", status: "received" }),
    ]);
    expect([...s].sort()).toEqual(["a", "c"]);
  });
});

describe("countLabel", () => {
  it("dice qué cuenta", () => {
    expect(countLabel("approvals", 1)).toBe("1 pendiente");
    expect(countLabel("approvals", 3)).toBe("3 pendientes");
    expect(countLabel("conversations", 2)).toBe("2 para contestar");
  });
});

describe("toAnswer y ownReplies", () => {
  const thread = (o: Partial<ThreadRow>): ThreadRow => ({ direction: "outbound", status: "sent", created_at: "2026-11-20T10:00:00Z", sent_at: null, lead_id: "a", ...o });
  const rows = [
    thread({ lead_id: "a", created_at: "2026-11-20T10:00:00Z" }),
    thread({ lead_id: "a", direction: "inbound", status: "received", created_at: "2026-11-21T10:00:00Z" }),
    thread({ lead_id: "b", direction: "inbound", status: "received", created_at: "2026-11-21T10:00:00Z" }),
  ];
  const unsent = (o: Partial<UnsentRow>): UnsentRow => ({ lead_id: "a", status: "pending_approval", created_at: "2026-11-22T10:00:00Z", followup_number: null, approval: "pending", ...o });

  it("saca a quien ya tiene la respuesta pedida a firma o firmada, igual que Hoy", () => {
    expect([...toAnswer(rows, [unsent({ approval: "pending" })])]).toEqual(["b"]);
    expect([...toAnswer(rows, [unsent({ approval: "approved" })])]).toEqual(["b"]);
  });

  it("un borrador, un seguimiento o un mensaje anterior a la respuesta no cuentan como contestada", () => {
    expect([...toAnswer(rows, [unsent({ status: "draft", approval: null })])].sort()).toEqual(["a", "b"]);
    expect([...toAnswer(rows, [unsent({ followup_number: 1 })])].sort()).toEqual(["a", "b"]);
    expect([...toAnswer(rows, [unsent({ created_at: "2026-11-20T12:00:00Z" })])].sort()).toEqual(["a", "b"]);
    expect([...toAnswer(rows, [unsent({ approval: null })])].sort()).toEqual(["a", "b"]);
  });

  it("se queda con la más avanzada", () => {
    const own = ownReplies(waitingSince(rows), [unsent({ status: "draft", approval: null }), unsent({ approval: "approved" }), unsent({ approval: "pending" })]);
    expect(own.get("a")).toBe("firmada");
    expect(own.has("b")).toBe(false);
  });

  it("unsentRows junta cada mensaje con su firma vigente", () => {
    const u = unsentRows(
      [
        { id: "m1", status: "pending_approval", created_at: "x", followup_number: null, conversations: { lead_id: "a" } },
        { id: "m2", status: "pending_approval", created_at: "x", followup_number: null, conversations: { lead_id: "b" } },
        { id: "m3", status: "draft", created_at: "x", followup_number: null, conversations: null },
      ],
      [
        { message_id: "m1", status: "pending" },
        { message_id: "m1", status: "approved" },
        { message_id: "m2", status: "pending" },
      ],
    );
    expect(u.map((x) => [x.lead_id, x.approval])).toEqual([
      ["a", "approved"],
      ["b", "pending"],
      [undefined, null],
    ]);
  });
});
