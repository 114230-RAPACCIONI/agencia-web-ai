"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { publishDemo } from "../demos/[id]/actions";
import { decideSendApproval } from "../demos/[id]/outreach-actions";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Tope por tanda: cada ítem es una llamada a la base y una decisión que el admin revisó. */
const MAX_BATCH = 50;

export type BulkState = { done?: number; failed?: number; error?: string } | null;

function selected(form: FormData): string[] {
  const ids = form.getAll("id").map(String).filter((v) => UUID.test(v));
  return [...new Set(ids)].slice(0, MAX_BATCH);
}

function summary(done: number, failed: number): BulkState {
  return { done, failed };
}

function refresh() {
  revalidatePath("/aprobaciones");
  revalidatePath("/demos");
}

/** Aprueba o rechaza varias demos pendientes. El estado y el contenido los vuelve a verificar la base. */
export async function bulkDecideDemos(_prev: BulkState, form: FormData): Promise<BulkState> {
  const ids = selected(form);
  if (!ids.length) return { error: "Elegí al menos un ítem." };
  const approve = form.get("decision") === "approve";
  const { supabase, user } = await requireAdmin();

  let done = 0;
  const ok: string[] = [];
  for (const id of ids) {
    const { error } = await supabase.rpc("decide_demo_approval", { p_demo_id: id, p_approve: approve });
    if (!error) {
      done++;
      ok.push(id);
    }
  }
  if (ok.length) {
    await supabase.from("audit_events").insert(
      ok.map((id) => ({
        actor_id: user.id,
        action: approve ? "demo.approved" : "demo.approval_rejected",
        entity_type: "demo",
        entity_id: id,
        metadata: { bulk: true },
      })),
    );
  }
  refresh();
  return summary(done, ids.length - done);
}

/** Publica varias demos aprobadas. Cada una pasa por `publishDemo`: el trigger exige su aprobación. */
export async function bulkPublishDemos(_prev: BulkState, form: FormData): Promise<BulkState> {
  const ids = selected(form);
  if (!ids.length) return { error: "Elegí al menos un ítem." };
  let done = 0;
  for (const id of ids) {
    const r = await publishDemo(id);
    if (r?.link) done++;
  }
  refresh();
  return summary(done, ids.length - done);
}

/** Aprueba o rechaza varios mensajes. Cada ítem trae `demo:mensaje` porque el envío se hace desde la demo. */
export async function bulkDecideMessages(_prev: BulkState, form: FormData): Promise<BulkState> {
  const pairs = [
    ...new Set(
      form
        .getAll("id")
        .map(String)
        .filter((v) => {
          const [d, m, extra] = v.split(":");
          return !extra && UUID.test(d ?? "") && UUID.test(m ?? "");
        }),
    ),
  ].slice(0, MAX_BATCH);
  if (!pairs.length) return { error: "Elegí al menos un ítem." };
  const approve = form.get("decision") === "approve";

  let done = 0;
  for (const pair of pairs) {
    const [demoId, messageId] = pair.split(":");
    const r = await decideSendApproval(demoId, messageId, approve);
    if (!r?.error) done++;
  }
  revalidatePath("/aprobaciones");
  return summary(done, pairs.length - done);
}
