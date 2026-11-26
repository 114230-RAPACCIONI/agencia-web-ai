import { describe, expect, it } from "vitest";
import { isLocalSupabaseUrl, loadEnv, parseOptions, plan, selectOpen, toInsertRow } from "../../scripts/import-overture.mjs";
import { LeadIndex } from "@/lib/leads/dedupe";

describe("scripts/import-overture.mjs", () => {
  it("solo acepta Supabase local salvo --remote", () => {
    expect(isLocalSupabaseUrl("http://127.0.0.1:54321")).toBe(true);
    expect(isLocalSupabaseUrl("http://localhost:54321")).toBe(true);
    expect(isLocalSupabaseUrl("http://[::1]:54321")).toBe(true);
    expect(isLocalSupabaseUrl("https://abcd.supabase.co")).toBe(false);
    expect(isLocalSupabaseUrl("https://127.0.0.1.evil.io")).toBe(false);
    expect(isLocalSupabaseUrl("no es url")).toBe(false);
  });

  it("valida los flags", () => {
    expect(parseOptions({ rubros: "cafeteria" })).toHaveProperty("error");
    expect(parseOptions({ province: "AR-X" })).toHaveProperty("error");
    expect(parseOptions({ province: "AR-X", rubros: "cafeteria", bbox: "1,2" })).toHaveProperty("error");
    expect(parseOptions({ province: "AR-X", rubros: "cafeteria", "min-confidence": "2" })).toHaveProperty("error");
    expect(parseOptions({ province: "AR-X", rubros: "cafeteria", release: "latest;drop" })).toHaveProperty("error");
    const o = parseOptions({ province: "ar-x", rubros: "cafeteria,alojamiento", city: " Villa  General Belgrano ", "dry-run": true });
    expect(o).toMatchObject({
      province: { code: "AR-X", name: "Córdoba" },
      rubros: ["cafeteria", "alojamiento"],
      city: "Villa General Belgrano",
      minConfidence: 0.5,
      limit: 300,
      dryRun: true,
      remote: false,
    });
  });

  it("no inventa variables de entorno ni pisa las existentes", () => {
    const env = { NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:1" } as unknown as NodeJS.ProcessEnv;
    loadEnv(env, "/no/existe");
    expect(env).toEqual({ NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:1" });
  });

  it("descarta cerrados y baja confianza; vacío cuenta como abierto", () => {
    const { kept, stats } = selectOpen(
      [
        { id: "a", operating_status: null, confidence: 0.9 },
        { id: "b", operating_status: "open", confidence: 0.6 },
        { id: "c", operating_status: "permanently_closed", confidence: 0.99 },
        { id: "d", operating_status: "temporarily_closed", confidence: 0.99 },
        { id: "e", operating_status: null, confidence: 0.2 },
        { id: "f", operating_status: null, confidence: null },
      ],
      0.5,
    );
    expect(kept.map((p: { id: string }) => p.id)).toEqual(["a", "b"]);
    expect(stats).toEqual({ closed: 2, low_confidence: 2, status_open: 1, status_null: 1 });
  });

  const cand = (id: string, over: Record<string, unknown> = {}) => ({
    business_name: `Negocio ${id}`,
    city: "Villa General Belgrano",
    phone: null,
    domain: null,
    lat: -31.97,
    lon: -64.56,
    overture_id: `ov-${id.padStart(8, "0")}`,
    score: 50,
    ...over,
  });

  it("plan: idempotente por GERS id, vincula duplicados y respeta el tope", () => {
    const index = new LeadIndex([
      { id: "ya", business_name: "Negocio 1", city: null, phone: null, domain: null, lat: null, lon: null, overture_id: "ov-00000001" },
      { id: "osm", business_name: "Heladería X", city: "Villa General Belgrano", phone: "+5493546521877", domain: null, lat: null, lon: null, overture_id: null },
    ]);
    const p = plan(
      [
        cand("1"),
        cand("2", { phone: "3546 521877" }),
        cand("3", { score: 90 }),
        cand("4", { score: 80 }),
        cand("5", { score: 10, business_name: "Negocio 3" }),
        cand("6", { score: 5 }),
      ],
      index,
      2,
    );
    expect(p.already.map((c: { overture_id: string }) => c.overture_id)).toEqual(["ov-00000001"]);
    expect(p.insert.map((c: { overture_id: string }) => c.overture_id)).toEqual(["ov-00000003", "ov-00000004"]);
    expect(p.link).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: "osm", reason: "phone" }),
        expect.objectContaining({ id: "nuevo:ov-00000003", reason: "name_near" }),
      ]),
    );
    expect(p.over_limit).toBe(1);
  });

  it("la fila insertada solo lleva columnas de leads", () => {
    const row = toInsertRow({
      ...cand("9"),
      category: "cafetería",
      region: "Córdoba",
      address: null,
      email: null,
      website_url: null,
      has_website: false,
      web_presence: "none",
      rubro: "cafeteria",
      source_record: { provider: "overture" },
    });
    expect(row).toMatchObject({ source: "overture", country_code: "AR", overture_id: "ov-00000009", source_record: { provider: "overture" } });
    expect(row).not.toHaveProperty("web_presence");
    expect(row).not.toHaveProperty("rubro");
  });
});
