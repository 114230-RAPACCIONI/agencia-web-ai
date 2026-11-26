"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { latestOldSiteScores } from "@/lib/leads/observations";
import { computeScore, webSignalsFrom } from "@/lib/leads/score";
import { classifyWebsite } from "@/lib/leads/website";

/**
 * Recalcula el score de todos los prospectos con las reglas vigentes. De paso corrige los que tenían
 * una red social cargada como web (de antes de classifyWebsite): pasan a «sin página» y sin dominio.
 */
export async function recalcScores() {
  const { supabase, user } = await requireAdmin();
  const { data: leads } = await supabase
    .from("leads")
    .select("id,category,city,address,phone,email,has_website,website_url,domain,score")
    .limit(2000);
  const { data: oldSite } = await supabase
    .from("observations")
    .select("lead_id,signal_code,value_num,confidence,observed_at")
    .eq("signal_code", "old_site_score")
    .order("observed_at", { ascending: false })
    .limit(5000);
  const oldScores = latestOldSiteScores(oldSite);
  const { data: research } = await supabase
    .from("lead_research")
    .select("lead_id,data")
    .order("created_at", { ascending: false })
    .limit(5000);
  const latest = new Map<string, unknown>();
  for (const r of research ?? []) if (!latest.has(r.lead_id)) latest.set(r.lead_id, r.data);
  let changed = 0;
  let socialFixed = 0;
  for (const l of leads ?? []) {
    const score = computeScore({ ...l, web: webSignalsFrom(latest.get(l.id)), old_site_score: oldScores.get(l.id) ?? null });
    const social = !!l.website_url && classifyWebsite(l.website_url) !== "own" && (l.has_website !== false || l.domain !== null);
    if (score === l.score && !social) continue;
    const { error } = await supabase
      .from("leads")
      .update(social ? { score, has_website: false, domain: null } : { score })
      .eq("id", l.id);
    if (!error) {
      changed++;
      if (social) socialFixed++;
    }
  }
  await supabase.from("audit_events").insert({
    actor_id: user.id,
    action: "lead.scores_recalculated",
    entity_type: "lead",
    entity_id: null,
    metadata: { changed, social_fixed: socialFixed },
  });
  revalidatePath("/leads");
}
