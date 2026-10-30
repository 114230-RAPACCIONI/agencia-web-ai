import { beforeEach, describe, expect, it, vi } from "vitest";

const { rpc, insert, publishDemo, decideSendApproval } = vi.hoisted(() => ({
  rpc: vi.fn(),
  insert: vi.fn(async () => ({ error: null })),
  publishDemo: vi.fn(),
  decideSendApproval: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({
  requireAdmin: async () => ({ user: { id: "u1" }, supabase: { rpc, from: () => ({ insert }) } }),
}));
vi.mock("@/app/(dashboard)/demos/[id]/actions", () => ({ publishDemo }));
vi.mock("@/app/(dashboard)/demos/[id]/outreach-actions", () => ({ decideSendApproval }));

import { bulkDecideDemos, bulkDecideMessages, bulkPublishDemos } from "@/app/(dashboard)/aprobaciones/actions";

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
function form(ids: string[], decision?: string) {
  const f = new FormData();
  ids.forEach((i) => f.append("id", i));
  if (decision) f.set("decision", decision);
  return f;
}

beforeEach(() => {
  vi.clearAllMocks();
  rpc.mockResolvedValue({ error: null });
});

describe("aprobación en bloque", () => {
  it("sin ítems válidos no toca la base", async () => {
    expect(await bulkDecideDemos(null, form(["no-es-uuid"], "approve"))).toMatchObject({ error: expect.any(String) });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("deduplica, limita la tanda a 50 y cuenta los fallos", async () => {
    const ids = Array.from({ length: 70 }, (_, i) => uuid(i + 1));
    rpc.mockResolvedValueOnce({ error: { message: "x" } });
    const r = await bulkDecideDemos(null, form([...ids, ids[0]], "approve"));
    expect(rpc).toHaveBeenCalledTimes(50);
    expect(r).toEqual({ done: 49, failed: 1 });
    expect(insert).toHaveBeenCalledTimes(1);
  });

  it("rechazar usa p_approve=false", async () => {
    await bulkDecideDemos(null, form([uuid(1)], "reject"));
    expect(rpc).toHaveBeenCalledWith("decide_demo_approval", { p_demo_id: uuid(1), p_approve: false });
  });

  it("cualquier decisión distinta de approve se trata como rechazo", async () => {
    await bulkDecideDemos(null, form([uuid(1)], "otra-cosa"));
    expect(rpc).toHaveBeenCalledWith("decide_demo_approval", { p_demo_id: uuid(1), p_approve: false });
  });

  it("publicar cuenta solo las que devuelven link", async () => {
    publishDemo.mockResolvedValueOnce({ link: "x" }).mockResolvedValueOnce({ error: "no" });
    expect(await bulkPublishDemos(null, form([uuid(1), uuid(2)]))).toEqual({ done: 1, failed: 1 });
  });

  it("mensajes: ignora pares mal formados y decide con demo y mensaje", async () => {
    decideSendApproval.mockResolvedValue(null);
    const r = await bulkDecideMessages(null, form([`${uuid(1)}:${uuid(2)}`, uuid(3), `${uuid(1)}:${uuid(2)}:x`], "approve"));
    expect(decideSendApproval).toHaveBeenCalledTimes(1);
    expect(decideSendApproval).toHaveBeenCalledWith(uuid(1), uuid(2), true);
    expect(r).toEqual({ done: 1, failed: 0 });
  });
});
