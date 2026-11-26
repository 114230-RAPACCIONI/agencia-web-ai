import { describe, expect, it } from "vitest";
import { PAGE_SIZE, contactLabel, keptFields, listHref, parseListParams, rangeLine, sortLink, webLabel } from "@/lib/ui/leads-list";

describe("parseListParams", () => {
  it("valores por defecto", () => {
    expect(parseListParams({})).toEqual({ q: "", status: null, web: null, sort: "recent", dir: "desc", page: 1 });
  });
  it("lee lo válido y descarta lo raro", () => {
    expect(parseListParams({ q: " pan%_ ", status: "new", web: "sin", sort: "score", p: "3" })).toMatchObject({
      q: "pan",
      status: "new",
      web: "sin",
      sort: "score",
      dir: "desc",
      page: 3,
    });
    expect(parseListParams({ status: "x", web: "y", sort: "z", dir: "w", p: "-4" })).toMatchObject({ status: null, web: null, sort: "recent", dir: "desc", page: 1 });
  });
  it("el nombre ordena de A a Z por defecto", () => {
    expect(parseListParams({ sort: "name" }).dir).toBe("asc");
  });
});

describe("listHref", () => {
  const base = parseListParams({ q: "pan", status: "new", p: "2" });
  it("omite lo que está por defecto", () => {
    expect(listHref(parseListParams({}))).toBe("/leads");
    expect(listHref(parseListParams({ sort: "score" }))).toBe("/leads?sort=score");
  });
  it("cambiar un filtro vuelve a la página 1", () => {
    expect(listHref(base, { status: "won" })).toBe("/leads?q=pan&status=won");
  });
  it("cambiar de página conserva los filtros", () => {
    expect(listHref(base, { page: 3 })).toBe("/leads?q=pan&status=new&p=3");
  });
});

describe("keptFields", () => {
  it("conserva filtros y orden, no el texto ni la página", () => {
    expect(keptFields(parseListParams({ q: "pan", status: "new", web: "sin", sort: "score", dir: "asc", p: "2" }))).toEqual([
      ["status", "new"],
      ["web", "sin"],
      ["sort", "score"],
      ["dir", "asc"],
    ]);
    expect(keptFields(parseListParams({}))).toEqual([]);
  });
});

describe("sortLink", () => {
  it("una columna nueva usa su sentido natural; la activa lo invierte", () => {
    const p = parseListParams({});
    expect(sortLink(p, "score")).toEqual({ href: "/leads?sort=score", dir: null });
    expect(sortLink(p, "recent")).toEqual({ href: "/leads?dir=asc", dir: "desc" });
    expect(sortLink(parseListParams({ sort: "score" }), "score").href).toBe("/leads?sort=score&dir=asc");
  });
});

describe("webLabel", () => {
  it("clasifica la URL cargada", () => {
    expect(webLabel("https://lumbre.com.ar", null)).toEqual({ text: "Web propia", own: true });
    expect(webLabel("instagram.com/lumbre", true)).toEqual({ text: "Solo redes", own: false });
  });
  it("sin URL usa has_website", () => {
    expect(webLabel(null, false).text).toBe("Sin página");
    expect(webLabel(null, null).text).toBe("Sin dato");
  });
});

describe("contactLabel", () => {
  it("dice por dónde se lo contacta", () => {
    expect(contactLabel("341 555", "a@b.com")).toBe("Teléfono y email");
    expect(contactLabel("341 555", null)).toBe("Teléfono");
    expect(contactLabel(" ", "a@b.com")).toBe("Email");
    expect(contactLabel(null, "")).toBe("Sin contacto");
  });
});

describe("rangeLine", () => {
  it("cuenta la página", () => {
    expect(rangeLine(2, PAGE_SIZE, 152)).toBe("Mostrando 51 a 100 de 152");
    expect(rangeLine(1, 0, 0)).toBe("");
  });
});
