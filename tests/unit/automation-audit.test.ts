import { describe, expect, it, vi } from "vitest";
import { auditSites } from "@/lib/automation/audit";
import type { SiteAudit } from "@/lib/leads/site-audit";

type Lead = { id: string; category: string | null; city: string | null; address: string | null; phone: string | null; email: string | null; has_website: boolean; website_url: string | null };
const lead = (id: string, url: string | null): Lead => ({ id, category: "cafetería", city: "VGB", address: null, phone: "1", email: null, has_website: true, website_url: url });

/** DB falsa: leads de la campaña, observaciones previas y registro de escrituras. */
function fakeDb(leads: Lead[], audited: string[] = []) {
  const writes: { table: string; op: string; row: unknown }[] = [];
  const db = {
    from(table: string) {
      const q: Record<string, unknown> = {};
      for (const m of ["select", "eq", "in", "order", "limit"]) q[m] = () => q;
      q.maybeSingle = async () => ({ data: null, error: null });
      q.then = (r: (v: unknown) => unknown) =>
        r({
          data:
            table === "leads"
              ? leads
              : audited.map((lead_id) => ({ lead_id, signal_code: "old_site_score", value_num: 10, confidence: "verified", observed_at: "2026-11-01" })),
          error: null,
        });
      q.insert = async (row: unknown) => {
        writes.push({ table, op: "insert", row });
        return { error: null };
      };
      q.update = (row: unknown) => {
        writes.push({ table, op: "update", row });
        return { eq: async () => ({ error: null }) };
      };
      return q;
    },
  };
  return { db: db as never, writes };
}

const result = (url: string, score: number): SiteAudit => ({
  url,
  final_url: url,
  score,
  signals: score ? [{ code: "no_viewport", points: 25, evidence: "Sin viewport." }] : [],
  error: null,
});

describe("auditSites", () => {
  it("apagado por defecto: no lee ni pide nada", async () => {
    const audit = vi.fn();
    const { db, writes } = fakeDb([lead("a", "https://a.com.ar")]);
    expect(await auditSites(db, { id: "c1" }, audit)).toEqual({ audited: 0, failed: 0 });
    expect(await auditSites(db, { id: "c1", daily_site_audits: 0 }, audit)).toEqual({ audited: 0, failed: 0 });
    expect(audit).not.toHaveBeenCalled();
    expect(writes).toEqual([]);
  });

  it("revisa solo webs propias sin revisión previa, con tope", async () => {
    const audit = vi.fn(async (url: string) => result(url, 70));
    const { db, writes } = fakeDb([
      lead("ig", "https://instagram.com/x"),
      lead("hecho", "https://hecho.com.ar"),
      lead("a", "https://a.com.ar"),
      lead("b", "https://b.com.ar"),
      lead("c", "https://c.com.ar"),
    ], ["hecho"]);
    const r = await auditSites(db, { id: "c1", daily_site_audits: 2 }, audit);
    expect(r).toEqual({ audited: 2, failed: 0 });
    expect(audit.mock.calls.map((c) => c[0])).toEqual(["https://a.com.ar", "https://b.com.ar"]);
    const scores = writes.filter((w) => w.table === "leads" && w.op === "update").map((w) => w.row);
    // teléfono 30 + ciudad 5 + web vieja 25
    expect(scores).toEqual([{ score: 60 }, { score: 60 }]);
    const obs = writes.filter((w) => w.table === "observations").map((w) => w.row as { signal_code: string }[]);
    expect(obs[0].map((o) => o.signal_code)).toEqual(["old_site_score", "old_site_signal"]);
  });

  it("una revisión que tira error cuenta como fallida y sigue", async () => {
    const audit = vi.fn(async (url: string) => {
      if (url.includes("a.com")) throw new Error("boom");
      return { ...result(url, 0), error: "blocked_address" };
    });
    const { db } = fakeDb([lead("a", "https://a.com.ar"), lead("b", "https://b.com.ar")]);
    const r = await auditSites(db, { id: "c1", daily_site_audits: 5 }, audit);
    expect(r).toMatchObject({ audited: 0, failed: 2 });
  });
});
