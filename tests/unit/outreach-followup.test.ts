import { describe, expect, it } from "vitest";
import { followupBody, nextFollowup, type FollowupMsg } from "@/lib/outreach/followup";
import { bodyProblem } from "@/lib/outreach/message";

const day = 86_400_000;
const now = new Date("2026-11-10T12:00:00Z");
const ago = (d: number) => new Date(now.getTime() - d * day).toISOString();
const out = (sent: number | null, n: number | null = null, status = "sent"): FollowupMsg => ({
  direction: "outbound",
  status,
  followup_number: n,
  sent_at: sent === null ? null : ago(sent),
});

describe("nextFollowup", () => {
  it("espera 3 días tras el primer contacto", () => {
    expect(nextFollowup([out(2)], now)).toBeNull();
    expect(nextFollowup([out(3)], now)).toBe(1);
  });
  it("el seguimiento 2 espera 4 días desde el último enviado", () => {
    expect(nextFollowup([out(8), out(3, 1)], now)).toBeNull();
    expect(nextFollowup([out(8), out(4, 1)], now)).toBe(2);
  });
  it("no pasa de 2 seguimientos", () => {
    expect(nextFollowup([out(20), out(15, 1), out(10, 2)], now)).toBeNull();
  });
  it("una respuesta lo frena", () => {
    const reply: FollowupMsg = { direction: "inbound", status: "received", followup_number: null, sent_at: ago(1) };
    expect(nextFollowup([out(10), reply], now)).toBeNull();
  });
  it("no crea otro si hay uno en curso", () => {
    expect(nextFollowup([out(10), out(null, 1, "pending_approval")], now)).toBeNull();
  });
  it("sin primer contacto enviado no hay seguimiento", () => {
    expect(nextFollowup([out(null, null, "draft")], now)).toBeNull();
  });
});

describe("followupBody", () => {
  it.each([1, 2] as const)("seguimiento %i es válido, trae link y baja", (n) => {
    for (const ch of ["whatsapp", "email"] as const) {
      const b = followupBody({ business_name: "Lo de Ana" }, ch, n, "Tomi");
      expect(bodyProblem(b)).toBeNull();
      expect(b).toContain("no les escribo más");
    }
  });
  it("sin remitente queda el marcador y bodyProblem lo detecta", () => {
    expect(bodyProblem(followupBody({ business_name: "X" }, "whatsapp", 1, ""))).not.toBeNull();
  });
});
