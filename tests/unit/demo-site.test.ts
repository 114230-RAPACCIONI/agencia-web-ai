import { describe, expect, it } from "vitest";
import { demoLink, pendingDeploy, planDeploy, siteBase, siteState, type DeployRow } from "@/lib/demos/site";

const NOW = Date.parse("2026-11-26T12:00:00Z");
const A = "AAAAAAAAAAAAAAAAAAAAAA";
const B = "BBBBBBBBBBBBBBBBBBBBBB";
const future = new Date(NOW + 86_400_000).toISOString();
const past = new Date(NOW - 1).toISOString();

const row = (o: Partial<DeployRow>): DeployRow => ({ id: "d1", status: "published", public_slug: A, live_slug: null, expires_at: future, ...o });

describe("siteState", () => {
  it("publicada y vigente: en la web solo si lo subido es su link actual", () => {
    expect(siteState(row({ live_slug: A }), NOW)).toBe("en_la_web");
    expect(siteState(row({}), NOW)).toBe("falta_subir");
    // Renovar el link deja el viejo online hasta subir de nuevo.
    expect(siteState(row({ public_slug: B, live_slug: A }), NOW)).toBe("falta_subir");
  });

  it("revocada o vencida que sigue subida falta bajarla", () => {
    expect(siteState(row({ status: "revoked", public_slug: null, live_slug: A }), NOW)).toBe("falta_bajar");
    expect(siteState(row({ expires_at: past, live_slug: A }), NOW)).toBe("falta_bajar");
    expect(siteState(row({ expires_at: past }), NOW)).toBe("fuera");
    expect(siteState(row({ status: "draft", public_slug: null }), NOW)).toBe("fuera");
  });

  it("sin vencimiento sigue vigente", () => {
    expect(siteState(row({ expires_at: null, live_slug: A }), NOW)).toBe("en_la_web");
  });
});

describe("link", () => {
  it("arma el link fijo con barra final y rechaza slugs raros", () => {
    expect(demoLink(A, "https://propuestas.pages.dev")).toBe(`https://propuestas.pages.dev/${A}/`);
    expect(demoLink("../x", "https://propuestas.pages.dev")).toBeNull();
    expect(demoLink(A, null)).toBeNull();
  });

  it("la base sale de DEMOS_SITE_URL; en producción no se adivina", () => {
    expect(siteBase({ DEMOS_SITE_URL: "https://propuestas.pages.dev/" })).toBe("https://propuestas.pages.dev");
    expect(siteBase({ NODE_ENV: "development" })).toBe("http://localhost:8788");
    expect(siteBase({ NODE_ENV: "production" })).toBeNull();
    expect(siteBase({ DEMOS_SITE_URL: "javascript:alert(1)" })).toBeNull();
  });
});

describe("planDeploy", () => {
  it("sube las vigentes que se pueden mostrar y baja lo que ya no va", () => {
    const rows = [
      row({ id: "ok" }),
      row({ id: "rota", public_slug: B }),
      row({ id: "revocada", status: "revoked", public_slug: null, live_slug: "CCCCCCCCCCCCCCCCCCCCCC" }),
      row({ id: "vencida", public_slug: "DDDDDDDDDDDDDDDDDDDDDD", expires_at: past, live_slug: "DDDDDDDDDDDDDDDDDDDDDD" }),
      row({ id: "vieja", status: "revoked", public_slug: null }),
    ];
    const p = planDeploy(rows, NOW, (d) => d.id !== "rota");
    expect(p.include.map((d) => d.id)).toEqual(["ok"]);
    expect(p.broken.map((d) => d.id)).toEqual(["rota"]);
    expect(p.takeDown.map((d) => d.id)).toEqual(["revocada", "vencida"]);
  });

  it("una que no se puede mostrar y estaba subida se baja", () => {
    const p = planDeploy([row({ live_slug: A })], NOW, () => false);
    expect(p.takeDown.map((d) => d.id)).toEqual(["d1"]);
  });

  it("cuenta lo que espera una subida", () => {
    expect(pendingDeploy([row({}), row({ live_slug: A }), row({ status: "revoked", public_slug: null, live_slug: A })], NOW)).toEqual({ up: 1, down: 1 });
  });
});
