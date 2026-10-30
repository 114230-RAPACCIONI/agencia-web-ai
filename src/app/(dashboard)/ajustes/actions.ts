"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";

export async function setOutreachPaused(paused: boolean) {
  const { supabase, user } = await requireAdmin();
  const { error } = await supabase
    .from("app_settings")
    .update({ outreach_paused: paused })
    .eq("id", true);
  if (error) return;
  await supabase.from("audit_events").insert({
    actor_id: user.id,
    action: paused ? "outreach.paused" : "outreach.resumed",
    entity_type: "app_settings",
    metadata: {},
  });
  revalidatePath("/ajustes");
  revalidatePath("/");
}
