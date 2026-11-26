"use server";

import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { decideApproval, publishDemo, requestApproval } from "../demos/[id]/actions";
import { decideSendApproval, sendMessage } from "../demos/[id]/outreach-actions";
import { markReplyHandled } from "../leads/[id]/actions";
import { decideTermsApproval } from "../leads/[id]/project-actions";

/**
 * Las decisiones del atril de Hoy. Solo encadena las acciones de cada pantalla (que validan,
 * auditan y dejan que la base verifique la aprobación) y refresca Hoy para que la cola se mueva.
 */
export type HoyOp =
  | "sign_publish"
  | "reject_demo"
  | "request_demo"
  | "publish"
  | "sign_msg"
  | "reject_msg"
  | "send"
  | "sign_terms"
  | "reject_terms"
  | "handled";

export type HoyState = { op: HoyOp; error?: string; link?: string; href?: string; done?: string } | null;

const s = (f: FormData, k: string) => String(f.get(k) ?? "");

async function demoStatus(id: string): Promise<string | null> {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("demos").select("status").eq("id", id).maybeSingle();
  return data?.status ?? null;
}

async function run(op: HoyOp, f: FormData): Promise<Omit<NonNullable<HoyState>, "op">> {
  const id = s(f, "id");
  switch (op) {
    case "sign_publish": {
      await decideApproval(id, true);
      if ((await demoStatus(id)) !== "approved")
        return { error: "No se pudo firmar: la firma venció o la demo cambió. Abrí la demo para revisarla." };
      const r = await publishDemo(id);
      return r?.link ? { link: r.link, done: "Firmada y publicada. Falta subirla para que el link ande." } : { error: r?.error ?? "Firmada, pero no se pudo publicar." };
    }
    case "reject_demo":
      await decideApproval(id, false);
      return (await demoStatus(id)) === "draft" ? { done: "Rechazada: volvió a borrador." } : { error: "No se pudo rechazar." };
    case "request_demo":
      await requestApproval(id);
      return (await demoStatus(id)) === "pending_approval"
        ? { done: "Firma pedida." }
        : { error: "No se pudo pedir la firma: revisá que tenga página y contenido revisado." };
    case "publish": {
      const r = await publishDemo(id);
      return r?.link ? { link: r.link, done: "Publicada. Falta subirla para que el link ande." } : { error: r?.error ?? "No se pudo publicar." };
    }
    case "sign_msg":
    case "reject_msg": {
      const r = await decideSendApproval(s(f, "demo"), id, op === "sign_msg");
      return r?.error ? r : { done: op === "sign_msg" ? "Firmado. Ya se puede mandar." : "Rechazado: volvió a borrador." };
    }
    case "send": {
      const r = await sendMessage(s(f, "demo"), id);
      return r?.href ? { href: r.href, done: "Marcado como enviado." } : { error: r?.error ?? "No se pudo mandar." };
    }
    case "sign_terms":
    case "reject_terms": {
      await decideTermsApproval(s(f, "lead"), id, op === "sign_terms");
      const { supabase } = await requireAdmin();
      const { data } = await supabase
        .from("approvals")
        .select("status")
        .eq("project_id", id)
        .eq("kind", "accept_terms")
        .order("requested_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      const want = op === "sign_terms" ? "approved" : "rejected";
      return data?.status === want
        ? { done: op === "sign_terms" ? "Condiciones firmadas." : "Condiciones rechazadas." }
        : { error: "No se pudo registrar la decisión." };
    }
    case "handled": {
      const r = await markReplyHandled(id);
      return r?.error ? { error: r.error } : { done: r?.ok ?? "Marcada como contestada." };
    }
  }
}

const OPS = new Set<HoyOp>(["sign_publish", "reject_demo", "request_demo", "publish", "sign_msg", "reject_msg", "send", "sign_terms", "reject_terms", "handled"]);

export async function hoyAction(_prev: HoyState, form: FormData): Promise<HoyState> {
  const op = s(form, "op") as HoyOp;
  if (!OPS.has(op)) return null;
  const result = await run(op, form);
  refresh();
  return { op, ...result };
}
