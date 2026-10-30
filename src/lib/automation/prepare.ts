/**
 * Paso «preparar» del piloto automático: para leads nuevos con buen puntaje crea la demo en borrador
 * con texto de IA. No la revisa, no pide publicación ni escribe mensajes: eso lo decide el admin
 * (el trigger de la base exige revisión y aprobación humanas). Corre con service_role (cron).
 */
import { AiError } from "@/lib/ai/claude";
import { BudgetError } from "@/lib/ai/budget";
import { generateDemoCopy, type CopyResult, type LeadFacts } from "@/lib/ai/demo-copy";
import { initialContent, templateForCategory } from "@/lib/demos/templates";
import { contactHash } from "@/lib/outreach/message";
import type { Db } from "@/lib/supabase/db";

export type PrepareCampaign = { id: string; daily_prepare: number; min_score: number };

export type PrepareResult = {
  status: "ok" | "partial" | "stopped";
  prepared: number;
  failed: number;
  costUsd: number;
  error?: string;
};

type Copy = (db: Db, lead: LeadFacts, sampleServices: string[]) => Promise<CopyResult>;

type LeadRow = LeadFacts & { email: string | null };

/** Contacto en la lista de bajas: no se gasta IA en él. Sin pepper no se puede verificar y se sigue (el envío lo vuelve a chequear). */
async function isSuppressed(db: Db, lead: LeadRow): Promise<boolean> {
  const pepper = process.env.SUPPRESSION_PEPPER;
  if (!pepper) return false;
  const checks: { kind: "phone" | "email"; hash: string }[] = [];
  if (lead.phone) checks.push({ kind: "phone", hash: contactHash("phone", lead.phone, pepper) });
  if (lead.email) checks.push({ kind: "email", hash: contactHash("email", lead.email, pepper) });
  for (const c of checks) {
    const { data } = await db.from("suppression_list").select("id").eq("kind", c.kind).eq("value_hash", c.hash).maybeSingle();
    if (data) return true;
  }
  return false;
}

export async function prepare(db: Db, campaign: PrepareCampaign, copy: Copy = generateDemoCopy): Promise<PrepareResult> {
  const out: PrepareResult = { status: "ok", prepared: 0, failed: 0, costUsd: 0 };
  const limit = campaign.daily_prepare;

  // Se traen más candidatos que el tope porque algunos ya tienen demo o no tienen plantilla.
  const { data: leads, error } = await db
    .from("leads")
    .select("id,business_name,category,city,region,address,phone,email")
    .eq("campaign_id", campaign.id)
    .eq("status", "new")
    .gte("score", campaign.min_score)
    .order("score", { ascending: false })
    .limit(limit * 3);
  if (error) return { ...out, status: "stopped", error: error.message };
  if (!leads?.length) return out;

  const { data: withDemo, error: demoErr } = await db.from("demos").select("lead_id").in("lead_id", leads.map((l) => l.id));
  if (demoErr) return { ...out, status: "stopped", error: demoErr.message };
  const hasDemo = new Set((withDemo ?? []).map((d) => d.lead_id));

  for (const lead of leads) {
    if (out.prepared >= limit) break;
    const template = templateForCategory(lead.category);
    if (hasDemo.has(lead.id) || !template) continue;

    try {
      if (await isSuppressed(db, lead)) continue;
      // El texto se genera antes de crear la demo: si la IA falla no queda una demo vacía.
      const result = await copy(db, lead, template.sampleServices);
      out.costUsd += result.costUsd;
      const content = { ...initialContent(lead, template), ...result.patch, reviewed: false };
      const { data: demo, error: insertErr } = await db
        .from("demos")
        .insert({
          lead_id: lead.id,
          lane: "template",
          template: template.id,
          content,
          ai_draft: result.simulated ? null : result.patch,
        })
        .select("id")
        .single();
      if (insertErr || !demo) {
        out.failed++;
        continue;
      }
      await db.from("audit_events").insert({
        actor_id: null,
        action: "demo.prepared_auto",
        entity_type: "demo",
        entity_id: demo.id,
        metadata: { lead_id: lead.id, campaign_id: campaign.id, template: template.id, simulated: result.simulated },
      });
      out.prepared++;
    } catch (e) {
      if (e instanceof BudgetError) return { ...out, status: "stopped", error: e.message };
      out.failed++;
      if (!(e instanceof AiError)) out.error = e instanceof Error ? e.message.slice(0, 200) : "Error inesperado.";
    }
  }
  if (out.failed) out.status = "partial";
  return out;
}
