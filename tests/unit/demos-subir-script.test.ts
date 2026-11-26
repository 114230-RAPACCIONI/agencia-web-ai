import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { assetDirs, buildEnv, canRender, checkEnv, readEnvFile, toSiteRow } from "../../scripts/demos-subir.mjs";

const tmp = mkdtempSync(join(tmpdir(), "demos-subir-"));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

const prod = {
  NEXT_PUBLIC_SUPABASE_URL: "https://abcd.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "pub",
  SUPABASE_SECRET_KEY: "secreta",
  DEMOS_SITE_URL: "https://demos.ejemplo.com",
  CLOUDFLARE_API_TOKEN: "token",
  CLOUDFLARE_ACCOUNT_ID: "cuenta",
  CF_PAGES_PROJECT: "demos-trm",
};
const local = { NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "pub", SUPABASE_SECRET_KEY: "secreta" };

describe("scripts/demos-subir.mjs", () => {
  it("lee .env sin pisar el entorno y sin comillas", () => {
    const f = join(tmp, ".env.demos");
    writeFileSync(f, ['# comentario', 'CF_PAGES_PROJECT="demos-trm"', "DEMOS_SITE_URL='https://a.b'", "YA=archivo", "minuscula=no"].join("\n"));
    expect(readEnvFile(f, { YA: "entorno" })).toEqual({ YA: "entorno", CF_PAGES_PROJECT: "demos-trm", DEMOS_SITE_URL: "https://a.b" });
    expect(readEnvFile(join(tmp, "no-existe"), { A: "1" })).toEqual({ A: "1" });
  });

  it("pide lo que falta según el modo y no mezcla base local con Cloudflare", () => {
    expect(checkEnv(prod, { local: false })).toEqual({ base: "https://demos.ejemplo.com" });
    expect(checkEnv(local, { local: true })).toEqual({ base: "http://localhost:8788" });
    expect(checkEnv({ ...prod, CLOUDFLARE_API_TOKEN: "" }, { local: false }).error).toMatch(/CLOUDFLARE_API_TOKEN/);
    expect(checkEnv(local, { local: false }).error).toMatch(/Faltan/);
    expect(checkEnv({ ...prod, NEXT_PUBLIC_SUPABASE_URL: local.NEXT_PUBLIC_SUPABASE_URL }, { local: false }).error).toMatch(/--local/);
    expect(checkEnv(prod, { local: true }).error).toMatch(/tiene que ser local/);
    expect(checkEnv({ ...prod, DEMOS_SITE_URL: "no es url" }, { local: false }).error).toMatch(/DEMOS_SITE_URL/);
    expect(checkEnv({ ...prod, CF_PAGES_PROJECT: "Mi Proyecto" }, { local: false }).error).toMatch(/CF_PAGES_PROJECT/);
  });

  it("no sube lo que el renderer no puede mostrar", () => {
    const pages = [{ key: "cabanas-v1" }] as unknown as Parameters<typeof canRender>[1];
    const base = { template: null, design_spec: null, custom_page: null };
    expect(canRender({ ...base, custom_page: "cabanas-v1" }, pages)).toBe(true);
    expect(canRender({ ...base, custom_page: "inexistente-v1" }, pages)).toBe(false);
    expect(canRender({ ...base, template: "hotel" })).toBe(true);
    expect(canRender({ ...base, template: "no-existe" })).toBe(false);
    expect(canRender({ ...base, design_spec: { basura: true } })).toBe(false);
    expect(canRender(base)).toBe(false);
  });

  it("el JSON del sitio lleva solo lo que se muestra", () => {
    const d = {
      id: "x",
      status: "published",
      public_slug: "ZbmIQcqrv89x8M6ttcMb3w",
      live_slug: null,
      expires_at: "2099-01-01T00:00:00Z",
      template: "hotel",
      content: { name: "A" },
      design_spec: null,
      custom_page: null,
    };
    expect(toSiteRow(d)).toEqual({ slug: d.public_slug, template: "hotel", content: { name: "A" }, design_spec: null, custom_page: null });
    expect(() => toSiteRow({ ...d, public_slug: "../etc" })).toThrow(/link inválido/);
    expect(() => toSiteRow({ ...d, public_slug: null })).toThrow(/link inválido/);
  });

  it("copia las fotos de plantillas y solo las páginas a medida que se suben", () => {
    const pub = join(tmp, "public");
    for (const d of ["cafe", "templates", "custom/cabanas-v1", "custom/otra-v1"]) mkdirSync(join(pub, "demo-assets", d), { recursive: true });
    const dirs = assetDirs(pub, [{ custom_page: "cabanas-v1" }, { custom_page: null }]);
    expect(dirs.sort()).toEqual(["cafe", join("custom", "cabanas-v1")].sort());
    expect(assetDirs(join(tmp, "vacio"), [])).toEqual([]);
  });

  it("el build no recibe la clave secreta ni el token de Cloudflare", () => {
    const prev = { ...process.env };
    process.env.SUPABASE_SECRET_KEY = "secreta";
    process.env.CLOUDFLARE_API_TOKEN = "token";
    try {
      const e = buildEnv(prod, "https://demos.ejemplo.com");
      expect(Object.values(e)).not.toContain("secreta");
      expect(Object.values(e)).not.toContain("token");
      expect(e).toMatchObject({ NODE_ENV: "production", DEMOS_SITE_URL: "https://demos.ejemplo.com", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "pub" });
    } finally {
      process.env = prev;
    }
  });
});
