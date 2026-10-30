import { afterEach, describe, expect, it, vi } from "vitest";
import { prepare } from "@/lib/automation/prepare";
import { BudgetError } from "@/lib/ai/budget";
import { AiError } from "@/lib/ai/claude";
import type { CopyResult } from "@/lib/ai/demo-copy";

const campaign = { id: "c1", daily_prepare: 2, min_score: 0 };
const lead = (id: string, category = "peluquería") => ({
  id,
  business_name: `Negocio ${id}`,
  category,
  city: "Rosario",
  region: null,
  address: "Mitre 100",
  phone: "+5493414123456",
  email: null,
});
const patch: CopyResult["patch"] = {
  tagline: "Tu peluquería",
  about: "Texto.",
  services: [{ name: "Corte", description: "Corte." }],
  ctaLabel: "Llamar",
};
const ok = async (): Promise<CopyResult> => ({ patch, simulated: false, costUsd: 0.01 });

/** DB falsa: cada tabla devuelve filas fijas; registra inserts. */
function fakeDb(opts: { leads?: unknown[]; demos?: { lead_id: string }[]; suppressed?: boolean; insertError?: boolean }) {
  const inserts: { table: string; row: Record<string, unknown> }[] = [];
  const rows: Record<string, unknown> = {
    leads: { data: opts.leads ?? [], error: null },
    demos: { data: opts.demos ?? [], error: null },
  };
  const db = {
    from(table: string) {
      const q: Record<string, unknown> = {};
      for (const m of ["select", "eq", "gte", "order", "limit", "in"]) q[m] = () => q;
      q.maybeSingle = async () => ({ data: opts.suppressed ? { id: 1 } : null, error: null });
      q.then = (r: (v: unknown) => unknown) => r(rows[table] ?? { data: [], error: null });
      q.insert = (row: Record<string, unknown>) => {
        inserts.push({ table, row });
        const error = table === "demos" && opts.insertError ? { message: "x" } : null;
        return { select: () => ({ single: async () => ({ data: error ? null : { id: `d-${inserts.length}` }, error }) }), then: (r: (v: unknown) => unknown) => r({ error }) };
      };
      return q;
    },
  };
  return { db: db as never, inserts };
}

afterEach(() => vi.unstubAllEnvs());

describe("prepare", () => {
  it("crea demos en borrador sin revisar y respeta el tope", async () => {
    const { db, inserts } = fakeDb({ leads: [lead("a"), lead("b"), lead("c")] });
    const r = await prepare(db, campaign, ok);
    expect(r).toMatchObject({ status: "ok", prepared: 2, failed: 0 });
    expect(r.costUsd).toBeCloseTo(0.02);
    const demos = inserts.filter((i) => i.table === "demos");
    expect(demos).toHaveLength(2);
    expect(demos[0].row).toMatchObject({ lead_id: "a", lane: "template", ai_draft: patch });
    expect((demos[0].row.content as { reviewed: boolean }).reviewed).toBe(false);
    expect(inserts.filter((i) => i.table === "audit_events")).toHaveLength(2);
  });

  it("saltea leads con demo, sin plantilla o en la lista de bajas", async () => {
    vi.stubEnv("SUPPRESSION_PEPPER", "pimienta");
    const copy = vi.fn(ok);
    const a = fakeDb({ leads: [lead("a"), lead("b", "dentista")], demos: [{ lead_id: "a" }] });
    expect(await prepare(a.db, campaign, copy)).toMatchObject({ prepared: 0 });
    const b = fakeDb({ leads: [lead("c")], suppressed: true });
    expect(await prepare(b.db, campaign, copy)).toMatchObject({ prepared: 0 });
    expect(copy).not.toHaveBeenCalled();
  });

  it("corta la tanda al llegar al tope de gasto", async () => {
    const copy = vi.fn().mockResolvedValueOnce(await ok()).mockRejectedValueOnce(new BudgetError("tope"));
    const { db } = fakeDb({ leads: [lead("a"), lead("b"), lead("c")] });
    const r = await prepare(db, { ...campaign, daily_prepare: 3 }, copy);
    expect(r).toMatchObject({ status: "stopped", prepared: 1, error: "tope" });
    expect(copy).toHaveBeenCalledTimes(2);
  });

  it("un fallo de IA en un lead no frena a los demás ni deja demo", async () => {
    const copy = vi.fn().mockRejectedValueOnce(new AiError("datos no verificables")).mockResolvedValueOnce(await ok());
    const { db, inserts } = fakeDb({ leads: [lead("a"), lead("b")] });
    const r = await prepare(db, campaign, copy);
    expect(r).toMatchObject({ status: "partial", prepared: 1, failed: 1 });
    expect(inserts.filter((i) => i.table === "demos")).toHaveLength(1);
  });

  it("falla de insert cuenta como fallido", async () => {
    const { db } = fakeDb({ leads: [lead("a")], insertError: true });
    expect(await prepare(db, campaign, ok)).toMatchObject({ status: "partial", prepared: 0, failed: 1 });
  });
});
