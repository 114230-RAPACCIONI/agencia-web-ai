import { describe, expect, it } from "vitest";
import { createRateLimiter } from "@/lib/rate-limit";

describe("createRateLimiter", () => {
  it("corta al pasar el máximo y se libera al terminar la ventana", () => {
    const limit = createRateLimiter(2, 1000);
    expect(limit("a", 0).ok).toBe(true);
    expect(limit("a", 10).ok).toBe(true);
    const blocked = limit("a", 20);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfter).toBe(1);
    expect(limit("b", 20).ok).toBe(true);
    expect(limit("a", 1001).ok).toBe(true);
  });
});
