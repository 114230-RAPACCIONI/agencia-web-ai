"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { isProjectStatus, parseProject } from "@/lib/projects/input";
import type { LeadActionState } from "./actions";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function createProject(leadId: string, _p: LeadActionState, form: FormData): Promise<LeadActionState> {
  if (!UUID.test(leadId)) return { error: "Datos inválidos." };
  const parsed = parseProject({
    name: String(form.get("name") ?? ""),
    price: String(form.get("price") ?? ""),
    currency: String(form.get("currency") ?? ""),
    notes: String(form.get("notes") ?? ""),
  });
  if ("error" in parsed) return parsed;
  const a = await requireAdmin();
  const { data: lead } = await a.supabase.from("leads").select("id,status").eq("id", leadId).maybeSingle();
  if (!lead) return { error: "No se encontró el prospecto." };
  if (lead.status === "discarded") return { error: "El prospecto está descartado (o dio de baja)." };
  const { data, error } = await a.supabase
    .from("projects")
    .insert({ lead_id: leadId, ...parsed })
    .select("id")
    .single();
  if (error || !data) return { error: "No se pudo guardar el proyecto." };
  await a.supabase
    .from("leads")
    .update({ status: "negotiating" })
    .eq("id", leadId)
    .in("status", ["new", "validated", "demo_ready", "contacted", "replied"]);
  await a.supabase.from("audit_events").insert({
    actor_id: a.user.id,
    action: "project.created",
    entity_type: "project",
    entity_id: data.id,
    metadata: { lead_id: leadId, currency: parsed.currency },
  });
  revalidatePath(`/leads/${leadId}`);
  revalidatePath("/leads");
  return { ok: "Propuesta guardada." };
}

/** Pide (o decide) la aprobación de condiciones. Sin ella la base no deja pasar la propuesta a En curso. */
export async function requestTermsApproval(leadId: string, projectId: string): Promise<void> {
  if (!UUID.test(leadId) || !UUID.test(projectId)) return;
  const a = await requireAdmin();
  const { data, error } = await a.supabase.rpc("request_terms_approval", { p_project_id: projectId });
  if (error || !data) return;
  await a.supabase.from("audit_events").insert({
    actor_id: a.user.id,
    action: "project.terms_approval_requested",
    entity_type: "project",
    entity_id: projectId,
    metadata: { lead_id: leadId },
  });
  revalidatePath(`/leads/${leadId}`);
}

export async function decideTermsApproval(leadId: string, projectId: string, approve: boolean): Promise<void> {
  if (!UUID.test(leadId) || !UUID.test(projectId)) return;
  const a = await requireAdmin();
  const { error } = await a.supabase.rpc("decide_terms_approval", { p_project_id: projectId, p_approve: approve });
  if (error) return;
  await a.supabase.from("audit_events").insert({
    actor_id: a.user.id,
    action: approve ? "project.terms_approved" : "project.terms_rejected",
    entity_type: "project",
    entity_id: projectId,
    metadata: { lead_id: leadId },
  });
  revalidatePath(`/leads/${leadId}`);
}

/** Cambia el estado de un proyecto. Salir de Propuesta (salvo cancelar) exige aprobación de condiciones: lo verifica la base. Si el cliente acepta (en curso) el lead pasa a Ganado; si se cancela una propuesta, a Perdido. */
export async function setProjectStatus(
  leadId: string,
  projectId: string,
  _p: LeadActionState,
  form: FormData,
): Promise<LeadActionState> {
  const status = String(form.get("status") ?? "");
  if (!UUID.test(leadId) || !UUID.test(projectId) || !isProjectStatus(status)) return { error: "Datos inválidos." };
  const a = await requireAdmin();
  const { data: project } = await a.supabase
    .from("projects")
    .select("id,status")
    .eq("id", projectId)
    .eq("lead_id", leadId)
    .maybeSingle();
  if (!project) return { error: "No se encontró el proyecto." };
  if (project.status === status) return null;
  const { error } = await a.supabase.from("projects").update({ status }).eq("id", projectId);
  if (error) {
    return {
      error:
        error.code === "42501"
          ? "No se puede avanzar: faltan las condiciones aprobadas (o cambiaron después de aprobarlas)."
          : "No se pudo cambiar el estado.",
    };
  }
  if (status === "in_progress" && project.status === "proposal") {
    await a.supabase.from("leads").update({ status: "won" }).eq("id", leadId);
  } else if (status === "cancelled" && project.status === "proposal") {
    await a.supabase.from("leads").update({ status: "lost" }).eq("id", leadId).neq("status", "won");
  }
  await a.supabase.from("audit_events").insert({
    actor_id: a.user.id,
    action: "project.status_changed",
    entity_type: "project",
    entity_id: projectId,
    metadata: { from: project.status, to: status },
  });
  revalidatePath(`/leads/${leadId}`);
  revalidatePath("/leads");
  return null;
}
