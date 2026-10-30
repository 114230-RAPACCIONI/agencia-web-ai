import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scheduleFollowups } from "@/lib/automation/followups";

const now = new Date("2026-11-10T12:00:00Z");
const ago = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString();
const lead = { id: "l1", status: "contacted", business_name: "Lo de Ana", phone: "+5493414123456", email: null };
const sentFirst = { id: "m1", direction: "outbound", status: "sent", followup_number: null, sent_at: ago(5) };
const conv = (messages: unknown[], over: Record<string, unknown> = {}) => ({ id: "c1", channel: "whatsapp", lead_id: "l1", leads: lead, messages, ...over });

function fakeDb(opts: { convs: unknown[]; suppressed?: boolean; demo?: boolean; dup?: boolean }) {
  const inserts: { table: string; row: Record<string, unknown> }[] = [];
  const updates: { table: string; row: Record<string, unknown> }[] = [];
  const db = {
    from(table: string) {
      const q: Record<string, unknown> = {};
      for (const m of ["select", "eq", "limit"]) q[m] = () => q;
      q.then = (r: (v: unknown) => unknown) => r({ data: table === "conversations" ? opts.convs : [], error: null });
      q.maybeSingle = async () => ({ data: table === "suppression_list" ? (opts.suppressed ? { id: 1 } : null) : opts.demo === false ? null : { id: "d1" }, error: null });
      q.insert = (row: Record<string, unknown>) => {
        inserts.push({ table, row });
        const error = table === "messages" && opts.dup ? { code: "23505", message: "dup" } : null;
        return { select: () => ({ single: async () => ({ data: error ? null : { id: "m2", body_hash: "h" }, error }) }), then: (r: (v: unknown) => unknown) => r({ error: null }) };
      };
      q.update = (row: Record<string, unknown>) => {
        updates.push({ table, row });
        return q;
      };
      return q;
    },
  };
  return { db: db as never, inserts, updates };
}

beforeEach(() => {
  vi.stubEnv("OUTREACH_SENDER", "Tomi");
  vi.stubEnv("SUPPRESSION_PEPPER", "pepper");
});
afterEach(() => vi.unstubAllEnvs());

describe("scheduleFollowups", () => {
  it("crea el seguimiento 1 pendiente de aprobación", async () => {
    const { db, inserts, updates } = fakeDb({ convs: [conv([sentFirst])] });
    const r = await scheduleFollowups(db, { now });
    expect(r).toMatchObject({ status: "ok", created: 1, failed: 0 });
    expect(inserts.find((i) => i.table === "messages")?.row).toMatchObject({ direction: "outbound", status: "draft", followup_number: 1 });
    expect(inserts.find((i) => i.table === "approvals")?.row).toMatchObject({ kind: "send_message", message_id: "m2", payload_hash: "h" });
    expect(updates.find((u) => u.table === "messages")?.row).toEqual({ status: "pending_approval" });
  });
  it("falla cerrado sin remitente", async () => {
    vi.stubEnv("OUTREACH_SENDER", "");
    const { db, inserts } = fakeDb({ convs: [conv([sentFirst])] });
    expect(await scheduleFollowups(db, { now })).toMatchObject({ status: "stopped", created: 0 });
    expect(inserts).toHaveLength(0);
  });
  it("no escribe a quien está en bajas, sin demo publicada o con respuesta en otro canal", async () => {
    for (const o of [{ suppressed: true }, { demo: false }]) {
      const { db, inserts } = fakeDb({ convs: [conv([sentFirst])], ...o });
      expect((await scheduleFollowups(db, { now })).created).toBe(0);
      expect(inserts).toHaveLength(0);
    }
    const reply = { id: "m9", direction: "inbound", status: "received", followup_number: null, sent_at: ago(1) };
    const { db, inserts } = fakeDb({ convs: [conv([sentFirst]), conv([reply], { id: "c2", channel: "email" })] });
    expect((await scheduleFollowups(db, { now })).created).toBe(0);
    expect(inserts).toHaveLength(0);
  });
  it("una doble corrida no duplica (índice único)", async () => {
    const { db } = fakeDb({ convs: [conv([sentFirst])], dup: true });
    expect(await scheduleFollowups(db, { now })).toMatchObject({ created: 0, failed: 0 });
  });
  it("respeta el tope", async () => {
    const convs = [conv([sentFirst]), conv([sentFirst], { id: "c2", lead_id: "l2" })];
    const { db } = fakeDb({ convs });
    expect((await scheduleFollowups(db, { now, limit: 1 })).created).toBe(1);
  });
});
