"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";

const MAX_ACTIVE = 20;

export type LessonState = { error?: string } | null;

function clean(v: FormDataEntryValue | null, max: number): string | null {
  const t = typeof v === "string" ? v.trim().slice(0, max) : "";
  return t || null;
}

export async function createLesson(
  correctionId: number | null,
  _prev: LessonState,
  formData: FormData,
): Promise<LessonState> {
  const { supabase, user } = await requireAdmin();
  const rule = clean(formData.get("rule"), 300);
  if (!rule || rule.length < 5) return { error: "Escribí la regla (mínimo 5 caracteres)." };
  const category = clean(formData.get("category"), 80);

  const { count } = await supabase
    .from("ai_lessons")
    .select("id", { count: "exact", head: true })
    .eq("active", true);
  if ((count ?? 0) >= MAX_ACTIVE) {
    return { error: `Ya hay ${MAX_ACTIVE} reglas activas. Desactivá alguna antes de sumar otra.` };
  }

  const { data, error } = await supabase
    .from("ai_lessons")
    .insert({
      category,
      rule,
      bad_example: clean(formData.get("bad"), 300),
      good_example: clean(formData.get("good"), 300),
      source_correction_id: correctionId,
    })
    .select("id")
    .single();
  if (error || !data) return { error: "No se pudo guardar la regla." };
  await supabase.from("audit_events").insert({
    actor_id: user.id,
    action: "ai_lesson.created",
    entity_type: "ai_lesson",
    entity_id: String(data.id),
    metadata: { category: category ?? "", from_correction: correctionId != null },
  });
  revalidatePath("/aprendizaje");
  return null;
}

export async function setLessonActive(id: number, active: boolean) {
  const { supabase, user } = await requireAdmin();
  const { error } = await supabase.from("ai_lessons").update({ active }).eq("id", id);
  if (error) return;
  await supabase.from("audit_events").insert({
    actor_id: user.id,
    action: active ? "ai_lesson.activated" : "ai_lesson.deactivated",
    entity_type: "ai_lesson",
    entity_id: String(id),
  });
  revalidatePath("/aprendizaje");
}
