"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { AiError } from "@/lib/ai/claude";
import { generateDesignSpec } from "@/lib/ai/demo-art";
import { generateDemoCopy, importCopy, SIMULATED_MARK } from "@/lib/ai/demo-copy";
import { cleanReason, copyFields, wasEdited } from "@/lib/ai/corrections";
import { requireAdmin } from "@/lib/auth";
import { templateById, templateForCategory } from "@/lib/demos/templates";
import {
  parseDemoContent,
  parseServicesText,
  type DemoContent,
} from "@/lib/demos/content";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LINK_DAYS = 14;

export type ActionState = { error?: string; link?: string } | null;

async function audit(
  supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"],
  actorId: string,
  action: string,
  demoId: string,
  metadata: Record<string, string | boolean> = {},
) {
  await supabase.from("audit_events").insert({
    actor_id: actorId,
    action,
    entity_type: "demo",
    entity_id: demoId,
    metadata,
  });
  revalidatePath(`/demos/${demoId}`);
  revalidatePath("/demos");
}

export async function saveContent(
  demoId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!UUID.test(demoId)) return { error: "Demo inválida." };
  const { supabase, user } = await requireAdmin();
  const content: DemoContent = parseDemoContent({
    reviewed: formData.get("reviewed") === "on",
    businessName: formData.get("businessName"),
    tagline: formData.get("tagline"),
    about: formData.get("about"),
    services: parseServicesText(String(formData.get("services") ?? "")),
    hours: formData.get("hours"),
    phone: formData.get("phone"),
    whatsapp: formData.get("whatsapp"),
    address: formData.get("address"),
    ctaLabel: formData.get("ctaLabel"),
  });
  if (!content.businessName) return { error: "Falta el nombre del negocio." };
  if (content.reviewed && JSON.stringify(content).includes(SIMULATED_MARK)) {
    return { error: "Hay texto de prueba [SIMULADO]. Reemplazalo antes de marcar como revisado." };
  }

  const { data, error } = await supabase
    .from("demos")
    .update({ content })
    .eq("id", demoId)
    .eq("status", "draft")
    .select("id,ai_draft,leads(category)");
  if (error || !data?.length) {
    return { error: "No se pudo guardar (solo se edita en borrador)." };
  }
  if (content.reviewed && data[0].ai_draft) {
    // Capturar la corrección es secundario: si falla, no bloquea el guardado.
    const original = copyFields(data[0].ai_draft);
    const final = copyFields(content);
    await supabase.from("ai_corrections").upsert(
      {
        demo_id: demoId,
        category: data[0].leads?.category ?? null,
        original,
        final,
        edited: wasEdited(original, final),
        reason: cleanReason(formData.get("reason")),
      },
      { onConflict: "demo_id" },
    );
  }
  await audit(supabase, user.id, "demo.content_saved", demoId, {
    reviewed: content.reviewed,
  });
  return null;
}

export async function requestApproval(demoId: string) {
  if (!UUID.test(demoId)) return;
  const { supabase, user } = await requireAdmin();
  // Sin plantilla ni dirección de arte generada no hay nada que mostrar: no se pide aprobación.
  const { data: d } = await supabase.from("demos").select("template,design_spec").eq("id", demoId).maybeSingle();
  if (!d?.template && !d?.design_spec) return;
  const { error } = await supabase.rpc("request_demo_approval", {
    p_demo_id: demoId,
  });
  if (error) return;
  await audit(supabase, user.id, "demo.approval_requested", demoId);
}

/** Una demo a medida pasa a usar la plantilla del rubro una vez que esa plantilla existe. Solo en borrador. */
export async function assignTemplate(demoId: string) {
  if (!UUID.test(demoId)) return;
  const { supabase, user } = await requireAdmin();
  const { data: d } = await supabase
    .from("demos")
    .select("status,template,leads(category)")
    .eq("id", demoId)
    .maybeSingle();
  if (!d || d.status !== "draft" || d.template) return;
  const t = templateForCategory(d.leads?.category ?? null);
  if (!t) return;
  const { error } = await supabase.from("demos").update({ template: t.id, lane: "template" }).eq("id", demoId);
  if (error) return;
  await audit(supabase, user.id, "demo.template_assigned", demoId, { template: t.id });
  revalidatePath(`/demos/${demoId}`);
}

export async function decideApproval(demoId: string, approve: boolean) {
  if (!UUID.test(demoId)) return;
  const { supabase, user } = await requireAdmin();
  const { error } = await supabase.rpc("decide_demo_approval", {
    p_demo_id: demoId,
    p_approve: approve,
  });
  if (error) return;
  await audit(
    supabase,
    user.id,
    approve ? "demo.approved" : "demo.approval_rejected",
    demoId,
  );
}

/** Publica con token nuevo. El token en claro se devuelve una sola vez; en la base queda su hash. */
export async function publishDemo(
  demoId: string,
): Promise<ActionState> {
  if (!UUID.test(demoId)) return { error: "Demo inválida." };
  const { supabase, user } = await requireAdmin();
  const token = randomBytes(32).toString("base64url");
  const hash = createHash("sha256").update(token).digest("hex");
  const expires = new Date(Date.now() + LINK_DAYS * 86_400_000).toISOString();

  // Si no hay aprobación vigente con el hash exacto, el trigger de la base rechaza esto.
  const { data, error } = await supabase
    .from("demos")
    .update({
      status: "published",
      preview_token_hash: hash,
      expires_at: expires,
    })
    .eq("id", demoId)
    .eq("status", "approved")
    .select("id,lead_id");
  if (error || !data?.length) {
    return { error: "No se pudo publicar: falta una aprobación vigente." };
  }
  await supabase
    .from("leads")
    .update({ status: "demo_ready" })
    .eq("id", data[0].lead_id)
    .in("status", ["new", "validated"]);
  await audit(supabase, user.id, "demo.published", demoId, {
    expires_at: expires,
  });
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "";
  return { link: `${base}/d/${token}` };
}

/** Link nuevo para una demo ya publicada (el anterior deja de funcionar). */
export async function regenerateLink(
  demoId: string,
): Promise<ActionState> {
  if (!UUID.test(demoId)) return { error: "Demo inválida." };
  const { supabase, user } = await requireAdmin();
  const token = randomBytes(32).toString("base64url");
  const hash = createHash("sha256").update(token).digest("hex");
  const expires = new Date(Date.now() + LINK_DAYS * 86_400_000).toISOString();
  const { data, error } = await supabase
    .from("demos")
    .update({ preview_token_hash: hash, expires_at: expires })
    .eq("id", demoId)
    .eq("status", "published")
    .select("id");
  if (error || !data?.length) return { error: "No se pudo regenerar el link." };
  await audit(supabase, user.id, "demo.link_regenerated", demoId, {
    expires_at: expires,
  });
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "";
  return { link: `${base}/d/${token}` };
}

export async function revokeDemo(demoId: string) {
  if (!UUID.test(demoId)) return;
  const { supabase, user } = await requireAdmin();
  const { data, error } = await supabase
    .from("demos")
    .update({ status: "revoked", preview_token_hash: null })
    .eq("id", demoId)
    .eq("status", "published")
    .select("id");
  if (error || !data?.length) return;
  await audit(supabase, user.id, "demo.revoked", demoId);
}

/** Genera el texto con la API de Claude (tope mensual y control anti-invención). Queda como borrador sin revisar. */
export async function generateContent(demoId: string): Promise<ActionState> {
  if (!UUID.test(demoId)) return { error: "Demo inválida." };
  const { supabase, user } = await requireAdmin();
  const { data: demo } = await supabase
    .from("demos")
    .select("id,status,template,content,leads(id,business_name,category,city,region,address,phone)")
    .eq("id", demoId)
    .maybeSingle();
  if (!demo || demo.status !== "draft" || !demo.leads) {
    return { error: "Solo se genera en una demo en borrador." };
  }

  let result;
  try {
    result = await generateDemoCopy(supabase, demo.leads, templateById(demo.template)?.sampleServices ?? []);
  } catch (e) {
    return { error: e instanceof AiError ? e.message : "No se pudo generar el texto." };
  }

  const content: DemoContent = { ...parseDemoContent(demo.content), ...result.patch, reviewed: false };
  const { data, error } = await supabase
    .from("demos")
    .update({ content, ai_draft: result.simulated ? null : result.patch })
    .eq("id", demoId)
    .eq("status", "draft")
    .select("id");
  if (error || !data?.length) return { error: "No se pudo guardar el texto." };
  await audit(supabase, user.id, "demo.copy_generated", demoId, { simulated: result.simulated });
  return null;
}

/** Importa el texto redactado por Claude (pegado a mano). Queda como borrador sin revisar. */
export async function importContent(
  demoId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!UUID.test(demoId)) return { error: "Demo inválida." };
  const { supabase, user } = await requireAdmin();
  const { data: demo } = await supabase
    .from("demos")
    .select("id,status,template,content,leads(id,business_name,category,city,region,address,phone)")
    .eq("id", demoId)
    .maybeSingle();
  if (!demo || demo.status !== "draft" || !demo.leads) {
    return { error: "Solo se importa en una demo en borrador." };
  }
  const template = templateById(demo.template);

  let patch;
  try {
    patch = importCopy(
      String(formData.get("json") ?? "").slice(0, 20_000),
      demo.leads,
      template?.sampleServices ?? [],
    );
  } catch (e) {
    return { error: e instanceof AiError ? e.message : "No se pudo importar el texto." };
  }

  const content: DemoContent = { ...parseDemoContent(demo.content), ...patch, reviewed: false };
  const { data, error } = await supabase
    .from("demos")
    .update({ content, ai_draft: patch })
    .eq("id", demoId)
    .eq("status", "draft")
    .select("id");
  if (error || !data?.length) return { error: "No se pudo guardar el texto." };
  await audit(supabase, user.id, "demo.copy_imported", demoId);
  return null;
}

/** Genera la dirección de arte (design_spec) para un rubro sin plantilla. Solo en borrador y sin plantilla. */
export async function generateDesign(demoId: string): Promise<ActionState> {
  if (!UUID.test(demoId)) return { error: "Demo inválida." };
  const { supabase, user } = await requireAdmin();
  const { data: demo } = await supabase
    .from("demos")
    .select("id,status,template,leads(id,business_name,category,city,region,address,phone)")
    .eq("id", demoId)
    .maybeSingle();
  if (!demo || demo.status !== "draft" || demo.template || !demo.leads) {
    return { error: "Solo se genera el diseño en una demo en borrador sin plantilla." };
  }

  let result;
  try {
    result = await generateDesignSpec(supabase, demo.leads);
  } catch (e) {
    return { error: e instanceof AiError ? e.message : "No se pudo generar el diseño." };
  }

  const { data, error } = await supabase
    .from("demos")
    .update({ design_spec: result.spec, lane: "generated" })
    .eq("id", demoId)
    .eq("status", "draft")
    .select("id");
  if (error || !data?.length) return { error: "No se pudo guardar el diseño." };
  await audit(supabase, user.id, "demo.design_generated", demoId, { simulated: result.simulated });
  return null;
}
