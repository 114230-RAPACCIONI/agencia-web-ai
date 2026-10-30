import { describe, expect, it } from "vitest";
import {
  LINK_MARK,
  VARIANTS,
  nextVariant,
  bodyProblem,
  contactHash,
  defaultBody,
  fillLink,
  sendHref,
} from "@/lib/outreach/message";

describe("outreach", () => {
  it("el borrador incluye link, nombre del negocio y baja", () => {
    const b = defaultBody({ business_name: "Nube" }, "whatsapp", "Tomi");
    expect(b).toContain(LINK_MARK);
    expect(b).toContain("Nube");
    expect(b).toContain("no les escribo más");
    expect(bodyProblem(b)).toBeNull();
  });
  it("sin remitente queda un marcador que bloquea la aprobación", () => {
    const b = defaultBody({ business_name: "Nube" }, "email", "");
    expect(bodyProblem(b)).toMatch(/corchetes/);
  });
  it("exige el marcador del link", () => {
    expect(bodyProblem("hola")).toMatch(/LINK/);
  });
  it("reemplaza todas las apariciones del link", () => {
    expect(fillLink(`a ${LINK_MARK} b ${LINK_MARK}`, "https://x/d/t")).toBe("a https://x/d/t b https://x/d/t");
  });
  it("el hash normaliza teléfono y email", () => {
    expect(contactHash("phone", "+54 9 11 1234-5678", "p")).toBe(contactHash("phone", "5491112345678", "p"));
    expect(contactHash("email", " A@B.com ", "p")).toBe(contactHash("email", "a@b.com", "p"));
    expect(contactHash("email", "a@b.com", "p")).not.toBe(contactHash("email", "a@b.com", "q"));
  });
  it("arma links de envío y rechaza contactos inválidos", () => {
    expect(sendHref("whatsapp", "11 1234-5678", "hola", "s")).toMatch(/^https:\/\/wa\.me\/1112345678\?text=hola$/);
    expect(sendHref("whatsapp", "123", "hola", "s")).toBeNull();
    expect(sendHref("email", "a@b.com", "hola", "Asunto")).toBe("mailto:a@b.com?subject=Asunto&body=hola");
    expect(sendHref("email", "nope", "hola", "s")).toBeNull();
  });
});

describe("versiones de mensaje", () => {
  it("nextVariant reparte parejo y empata por orden", () => {
    expect(nextVariant([])).toBe("directo");
    expect(nextVariant(["directo"])).toBe("pregunta");
    expect(nextVariant(["directo", "pregunta", null, "otra"])).toBe("observacion");
    expect(nextVariant(["directo", "pregunta", "observacion"])).toBe("directo");
  });
  it("todas las versiones llevan link, baja y pasan la validación", () => {
    for (const v of VARIANTS) {
      const body = defaultBody({ business_name: "Café Sol" }, "whatsapp", "Tomi", v);
      expect(body).toContain("Café Sol");
      expect(body).toContain("no les escribo más");
      expect(bodyProblem(body)).toBeNull();
    }
  });
});
