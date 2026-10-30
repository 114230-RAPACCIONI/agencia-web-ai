// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { createAdminClient } from "@/lib/supabase/admin";

describe("createAdminClient", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("falla si falta la secret key", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("SUPABASE_SECRET_KEY", "");
    expect(() => createAdminClient()).toThrow(/SUPABASE_SECRET_KEY/);
  });

  it("crea el cliente con las dos variables", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("SUPABASE_SECRET_KEY", "clave-de-prueba");
    expect(createAdminClient()).toBeTruthy();
  });
});
