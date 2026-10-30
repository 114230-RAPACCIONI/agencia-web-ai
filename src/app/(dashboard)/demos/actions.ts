"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { initialContent, templateForCategory } from "@/lib/demos/templates";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function createDemo(leadId: string) {
  if (!UUID.test(leadId)) return;
  const { supabase, user } = await requireAdmin();
  const { data: lead } = await supabase
    .from("leads")
    .select("business_name,category,city,phone,address")
    .eq("id", leadId)
    .single();
  if (!lead) return;
  // Sin plantilla para el rubro: demo "a medida" (lane custom), pendiente de diseño. No se reusa la de otro rubro.
  const template = templateForCategory(lead.category);

  const { data: demo, error } = await supabase
    .from("demos")
    .insert({
      lead_id: leadId,
      lane: template ? "template" : "custom",
      template: template?.id ?? null,
      content: initialContent(lead, template),
    })
    .select("id")
    .single();
  if (error || !demo) return;

  await supabase.from("audit_events").insert({
    actor_id: user.id,
    action: "demo.created",
    entity_type: "demo",
    entity_id: demo.id,
    metadata: { lead_id: leadId, template: template?.id ?? null, category: lead.category },
  });
  revalidatePath("/demos");
  redirect(`/demos/${demo.id}`);
}
