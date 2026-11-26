import { afterEach, describe, expect, it, vi } from "vitest";
import { prepare } from "@/lib/automation/prepare";

const campaign = { id: "c1", daily_prepare: 2, min_score: 0 };
const lead = (id: string, category = "peluquería") => ({
  id,
  business_name: `Negocio ${id}`,
  category,
  city: "Rosario",
  address: "Mitre 100",
  phone: "+5493414123456",
  email: null,
});

/** DB falsa: cada tabla devuelve filas fijas; registra inserts. */
function fakeDb(opts: { leads?: unknown[]; demos?: { lead_id: string }[]; suppressed?: boolean; insertError?: boolean; leadsError?: boolean }) {
  const inserts: { table: string; row: Record<string, unknown> }[] = [];
  const rows: Record<string, unknown> = {
    leads: opts.leadsError ? { data: null, error: { message: "db caída" } } : { data: opts.leads ?? [], error: null },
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
  it("abre demos a medida pendientes de diseño, sin gasto, y respeta el tope", async () => {
    const { db, inserts } = fakeDb({ leads: [lead("a"), lead("b"), lead("c")] });
    const r = await prepare(db, campaign);
    expect(r).toEqual({ status: "ok", prepared: 2, failed: 0, costUsd: 0 });
    const demos = inserts.filter((i) => i.table === "demos");
    expect(demos).toHaveLength(2);
    expect(demos[0].row).toMatchObject({ lead_id: "a", lane: "custom", template: null });
    expect(demos[0].row).not.toHaveProperty("custom_page");
    expect(demos[0].row).not.toHaveProperty("design_spec");
    const content = demos[0].row.content as { reviewed: boolean; services: unknown[]; about: string };
    expect(content.reviewed).toBe(false);
    // Sin plantilla no hay servicios de ejemplo: nada inventado sobre el negocio.
    expect(content.services).toEqual([]);
    expect(content.about).toBe("");
    const audits = inserts.filter((i) => i.table === "audit_events");
    expect(audits).toHaveLength(2);
    expect(audits[0].row).toMatchObject({ action: "demo.prepared_auto", metadata: { lane: "custom", campaign_id: "c1" } });
  });

  it("el rubro no cambia nada: todos salen pendientes de diseño", async () => {
    const { db, inserts } = fakeDb({ leads: [lead("a", "veterinaria"), lead("b", "barbería")] });
    expect(await prepare(db, campaign)).toMatchObject({ status: "ok", prepared: 2 });
    for (const d of inserts.filter((i) => i.table === "demos")) expect(d.row).toMatchObject({ lane: "custom", template: null });
  });

  it("saltea leads con demo o en la lista de bajas", async () => {
    vi.stubEnv("SUPPRESSION_PEPPER", "pimienta");
    const a = fakeDb({ leads: [lead("a")], demos: [{ lead_id: "a" }] });
    expect(await prepare(a.db, campaign)).toMatchObject({ prepared: 0 });
    const b = fakeDb({ leads: [lead("c"), lead("d", "dentista")], suppressed: true });
    expect(await prepare(b.db, campaign)).toMatchObject({ prepared: 0 });
    expect(b.inserts.filter((i) => i.table === "demos")).toHaveLength(0);
  });

  it("falla de insert cuenta como fallido", async () => {
    const { db } = fakeDb({ leads: [lead("a")], insertError: true });
    expect(await prepare(db, campaign)).toMatchObject({ status: "partial", prepared: 0, failed: 1 });
  });

  it("si la base falla al leer leads, se detiene", async () => {
    const { db } = fakeDb({ leadsError: true });
    expect(await prepare(db, campaign)).toMatchObject({ status: "stopped", prepared: 0, error: "db caída" });
  });
});
