import { describe, expect, it } from "vitest";
import { csvToRecords, parseCsv, parseWebsite, toLeadInput } from "@/lib/leads/input";

describe("toLeadInput", () => {
  it("normaliza y deriva dominio", () => {
    const r = toLeadInput({ business_name: "  Don  Mario ", website_url: "WWW.Mario.com.ar/inicio", email: "A@B.com" });
    expect(r).toMatchObject({ lead: { business_name: "Don Mario", domain: "mario.com.ar", has_website: true, email: "a@b.com" } });
  });
  it("rechaza datos inválidos", () => {
    expect(toLeadInput({ business_name: "" })).toHaveProperty("error");
    expect(toLeadInput({ business_name: "X", email: "nope" })).toHaveProperty("error");
    expect(toLeadInput({ business_name: "X", phone: "123" })).toHaveProperty("error");
    expect(toLeadInput({ business_name: "X", website_url: "javascript:alert(1)" })).toHaveProperty("error");
  });
  it("sin web => has_website false", () => {
    expect(toLeadInput({ business_name: "X" })).toMatchObject({ lead: { has_website: false, domain: null } });
  });
  it("una red social se guarda como enlace pero no es web propia", () => {
    expect(toLeadInput({ business_name: "X", website_url: "https://www.instagram.com/cafe.x" })).toMatchObject({
      lead: { website_url: "https://www.instagram.com/cafe.x", has_website: false, domain: null },
    });
    expect(toLeadInput({ business_name: "X", website_url: "linktr.ee/cafe" })).toMatchObject({ lead: { has_website: false, domain: null } });
  });
});

describe("parseWebsite", () => {
  it("solo http(s) con dominio", () => {
    expect(parseWebsite("ftp://x.com")).toBeNull();
    expect(parseWebsite("localhost")).toBeNull();
    expect(parseWebsite("x.com")?.domain).toBe("x.com");
  });
});

describe("csv", () => {
  it("parsea comillas, ; y encabezados con tildes", () => {
    const rows = parseCsv('Nombre;Teléfono;Dirección\n"Peluquería ""Lu""";11 5555 1234;"Calle 1\nPiso 2"\n');
    const r = csvToRecords(rows);
    expect(r).toMatchObject({ records: [{ business_name: 'Peluquería "Lu"', phone: "11 5555 1234", address: "Calle 1\nPiso 2" }] });
  });
  it("exige columna de nombre y filas", () => {
    expect(csvToRecords(parseCsv("ciudad\nRosario"))).toHaveProperty("error");
    expect(csvToRecords(parseCsv("nombre"))).toHaveProperty("error");
  });
});
