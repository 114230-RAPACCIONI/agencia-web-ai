import { describe, expect, it, vi } from "vitest";
import { discover, pickNew, type Campaign } from "@/lib/automation/discover";
import type { Candidate } from "@/lib/leads/osm";

const cand = (osm_id: string, over: Partial<Candidate> = {}): Candidate => ({
  business_name: `Negocio ${osm_id}`,
  category: "peluquería",
  city: "Rosario",
  region: null,
  address: "Mitre 100",
  phone: "+5493414123456",
  email: null,
  website_url: null,
  domain: null,
  has_website: false,
  osm_id,
  ...over,
});

const campaign: Campaign = {
  id: "c1",
  category: "peluqueria",
  city: "Rosario",
  country_code: "AR",
  daily_new_leads: 2,
  min_score: 0,
};

/** DB falsa mínima: registra inserts/updates por tabla. */
function fakeDb(opts: { existing?: string[]; leadError?: { code: string } | null } = {}) {
  const calls: { table: string; op: string; row: unknown }[] = [];
  const db = {
    from(table: string) {
      return {
        insert(row: unknown) {
          calls.push({ table, op: "insert", row });
          const error = opts.leadError ?? null;
          return { select: () => ({ single: async () => ({ data: error ? null : { id: 1 }, error }) }), then: (r: (v: { error: unknown }) => unknown) => r({ error }) };
        },
        update(row: unknown) {
          calls.push({ table, op: "update", row });
          return { eq: async () => ({ error: null }) };
        },
        select() {
          return { eq: () => ({ in: async () => ({ data: (opts.existing ?? []).map((osm_id) => ({ osm_id })), error: null }) }) };
        },
      };
    },
  };
  return { db: db as never, calls };
}

describe("pickNew", () => {
  it("descarta conocidos, filtra por score y respeta el tope", () => {
    const list = [cand("node/1"), cand("node/2"), cand("node/3")];
    expect(pickNew(list, new Set(["node/1"]), 0, 5).map((c) => c.osm_id)).toEqual(["node/2", "node/3"]);
    expect(pickNew(list, new Set(), 0, 2)).toHaveLength(2);
    expect(pickNew(list, new Set(), 101, 5)).toHaveLength(0);
  });
});

describe("discover", () => {
  it("inserta leads nuevos con campaña", async () => {
    const { db, calls } = fakeDb({ existing: ["node/1"] });
    const r = await discover(db, campaign, async () => [cand("node/1"), cand("node/2"), cand("node/3"), cand("node/4")]);
    expect(r).toMatchObject({ status: "ok", found: 4, inserted: 2 });
    const leads = calls.filter((c) => c.table === "leads" && c.op === "insert");
    expect(leads).toHaveLength(2);
    expect(leads[0].row).toMatchObject({ campaign_id: "c1", source: "osm", country_code: "AR" });
  });

  it("busca con la provincia de la campaña", async () => {
    const { db } = fakeDb();
    const search = vi.fn(async () => []);
    await discover(db, { ...campaign, province_code: "AR-X" }, search);
    expect(search).toHaveBeenCalledWith("peluqueria", "Rosario", "AR-X");
    await discover(db, campaign, search);
    expect(search).toHaveBeenLastCalledWith("peluqueria", "Rosario", null);
  });

  it("registra el error de la búsqueda", async () => {
    const { db } = fakeDb();
    const r = await discover(db, campaign, async () => ({ error: "OSM caído" }));
    expect(r).toMatchObject({ status: "failed", error: "OSM caído" });
  });
});
