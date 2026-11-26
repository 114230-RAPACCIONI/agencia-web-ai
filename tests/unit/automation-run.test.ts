import { describe, expect, it, vi } from "vitest";
import { runBatch } from "@/lib/automation/run";

const camp = (id: string) => ({ id, category: "peluqueria", city: "Rosario", province_code: null, country_code: "AR", daily_new_leads: 5, daily_prepare: 5, min_score: 0 });

type Opts = { paused?: boolean | null; campaigns?: ReturnType<typeof camp>[]; lockedIds?: string[] };

/** DB falsa: ajustes, campañas, candado de corridas y leads/demos vacíos. */
function fakeDb(o: Opts = {}) {
  const updates: { table: string; row: Record<string, unknown> }[] = [];
  let runSeq = 0;
  const db = {
    from(table: string) {
      let lastInsert: Record<string, unknown> = {};
      const q: Record<string, unknown> = {};
      for (const m of ["select", "eq", "gte", "order", "limit", "in"]) q[m] = () => q;
      q.maybeSingle = async () => ({ data: o.paused === null ? null : { automation_paused: o.paused ?? false }, error: null });
      q.then = (r: (v: unknown) => unknown) =>
        r({ data: table === "campaigns" ? (o.campaigns ?? []) : [], error: null });
      q.insert = (row: Record<string, unknown>) => {
        lastInsert = row;
        const locked = table === "automation_runs" && o.lockedIds?.includes(String(row.campaign_id));
        return {
          select: () => ({ single: async () => (locked ? { data: null, error: { code: "23505" } } : { data: { id: ++runSeq }, error: null }) }),
          then: (r: (v: unknown) => unknown) => r({ error: null, lastInsert }),
        };
      };
      q.update = (row: Record<string, unknown>) => {
        updates.push({ table, row });
        return { eq: async () => ({ error: null }) };
      };
      return q;
    },
  };
  return { db: db as never, updates };
}

describe("runBatch", () => {
  it("no hace nada con el interruptor activo o sin ajustes", async () => {
    const search = vi.fn();
    for (const paused of [true, null]) {
      const { db } = fakeDb({ paused, campaigns: [camp("a")] });
      expect(await runBatch(db, { search })).toMatchObject({ status: "paused", runs: [] });
    }
    expect(search).not.toHaveBeenCalled();
  });

  it("corre cada campaña activa y cierra su corrida", async () => {
    const { db, updates } = fakeDb({ campaigns: [camp("a"), camp("b")] });
    const r = await runBatch(db, { search: async () => [] });
    expect(r.status).toBe("done");
    expect(r.runs.map((x) => x.status)).toEqual(["ok", "ok"]);
    expect(updates.filter((u) => u.table === "automation_runs")).toHaveLength(2);
    expect(updates.filter((u) => u.table === "campaigns")).toHaveLength(2);
  });

  it("saltea la campaña con corrida en curso", async () => {
    const search = vi.fn(async () => []);
    const { db } = fakeDb({ campaigns: [camp("a"), camp("b")], lockedIds: ["a"] });
    const r = await runBatch(db, { search });
    expect(r.runs.map((x) => x.status)).toEqual(["skipped", "ok"]);
    expect(search).toHaveBeenCalledTimes(1);
  });

  it("revisa webs solo si la campaña lo pide y registra cuántas", async () => {
    const audit = vi.fn();
    const { db, updates } = fakeDb({ campaigns: [camp("a"), { ...camp("b"), daily_site_audits: 3 } as ReturnType<typeof camp>] });
    const r = await runBatch(db, { search: async () => [], audit });
    expect(r.runs.map((x) => x.audited)).toEqual([0, 0]);
    // La campaña «b» no tiene leads con web: el paso corre pero no llama al detector.
    expect(audit).not.toHaveBeenCalled();
    expect(updates.filter((u) => u.table === "automation_runs").every((u) => u.row.audited === 0)).toBe(true);
  });

  it("si la búsqueda falla, la corrida queda failed y no prepara", async () => {
    const { db, updates } = fakeDb({ campaigns: [camp("a")] });
    const r = await runBatch(db, { search: async () => ({ error: "OSM caído" }) });
    expect(r.runs[0]).toMatchObject({ status: "failed", error: "OSM caído" });
    expect(updates[0].row).toMatchObject({ status: "failed", prepared: 0 });
  });
});

