/**
 * Paso opcional «revisar webs» del piloto automático: a los leads nuevos de la campaña con web propia
 * y sin revisión previa les corre el detector de web vieja, con tope por corrida
 * (campaigns.daily_site_audits; 0 = apagado). Solo lee la portada pública y guarda señales. Corre con service_role.
 */
import { auditSite, type SiteAudit } from "@/lib/leads/site-audit";
import { fetchOldSiteScores, saveSiteAudit } from "@/lib/leads/site-audit-store";
import { classifyWebsite } from "@/lib/leads/website";
import type { Db } from "@/lib/supabase/db";

export type AuditCampaign = { id: string; daily_site_audits?: number | null };
export type AuditResult = { audited: number; failed: number; error?: string };

type Audit = (url: string) => Promise<SiteAudit>;

export async function auditSites(db: Db, campaign: AuditCampaign, audit: Audit = auditSite): Promise<AuditResult> {
  const limit = Math.max(0, Math.min(50, campaign.daily_site_audits ?? 0));
  const out: AuditResult = { audited: 0, failed: 0 };
  if (!limit) return out;
  const { data: leads, error } = await db
    .from("leads")
    .select("id,category,city,address,phone,email,has_website,website_url")
    .eq("campaign_id", campaign.id)
    .eq("status", "new")
    .eq("has_website", true)
    .order("score", { ascending: false })
    .limit(limit * 3);
  if (error) return { ...out, error: error.message };
  const own = (leads ?? []).filter((l) => l.website_url && classifyWebsite(l.website_url) === "own");
  const done = await fetchOldSiteScores(db, own.map((l) => l.id));
  for (const lead of own) {
    if (out.audited >= limit) break;
    if (done.has(lead.id)) continue;
    try {
      const r = await saveSiteAudit(db, lead, await audit(lead.website_url!));
      if (r.error) out.failed++;
      else out.audited++;
    } catch (e) {
      out.failed++;
      out.error = e instanceof Error ? e.message.slice(0, 200) : "Error inesperado.";
    }
  }
  if (out.failed && !out.error) out.error = `${out.failed} webs no se pudieron revisar.`;
  return out;
}
