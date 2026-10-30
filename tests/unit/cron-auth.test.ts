import { describe, expect, it } from "vitest";
import { isCronAuthorized } from "@/lib/automation/cron-auth";

const secret = "s3cret-de-prueba-123";

describe("isCronAuthorized", () => {
  it("acepta el Bearer exacto", () => {
    expect(isCronAuthorized(`Bearer ${secret}`, secret)).toBe(true);
  });
  it("rechaza header ausente, distinto o sin Bearer", () => {
    expect(isCronAuthorized(null, secret)).toBe(false);
    expect(isCronAuthorized("Bearer otro-secreto-123456", secret)).toBe(false);
    expect(isCronAuthorized(secret, secret)).toBe(false);
  });
  it("falla cerrado si el secreto falta o es corto", () => {
    expect(isCronAuthorized("Bearer ", "")).toBe(false);
    expect(isCronAuthorized("Bearer corto", "corto")).toBe(false);
    expect(isCronAuthorized("Bearer undefined", undefined)).toBe(false);
  });
});
