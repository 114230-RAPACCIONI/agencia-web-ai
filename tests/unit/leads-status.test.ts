import { describe, expect, it } from "vitest";
import { isLeadStatus, sanitizeSearch, statusLabel } from "@/lib/leads/status";

describe("leads status", () => {
  it("valida estados", () => {
    expect(isLeadStatus("new")).toBe(true);
    expect(isLeadStatus("hack")).toBe(false);
    expect(isLeadStatus(undefined)).toBe(false);
  });
  it("etiqueta", () => {
    expect(statusLabel("demo_ready")).toBe("Demo lista");
  });
  it("sanea búsqueda", () => {
    expect(sanitizeSearch("a%b_c,d(e)")).toBe("a b c d e");
    expect(sanitizeSearch("x".repeat(200))).toHaveLength(80);
  });
});
