/**
 * Orquestador del piloto automático: una tanda recorre las campañas activas (la menos reciente primero),
 * descubre leads nuevos y abre demos a medida pendientes de diseño. Respeta el interruptor global y deja una corrida por campaña.
 * Solo prepara datos: no publica ni envía nada. Corre con service_role (cron).
 */
import type { Db } from "@/lib/supabase/db";
import { auditSites, type AuditResult } from "./audit";
import { discover, type DiscoverResult } from "./discover";
import { prepare, type PrepareResult } from "./prepare";

type Search = NonNullable<Parameters<typeof discover>[2]>;
type Audit = NonNullable<Parameters<typeof auditSites>[2]>;

export type RunStatus = "ok" | "partial" | "failed" | "skipped";
export type CampaignRun = { campaignId: string; status: RunStatus; found: number; inserted: number; audited: number; prepared: number; costUsd: number; error?: string };
export type BatchResult = { status: "paused" | "done" | "error"; runs: CampaignRun[]; error?: string };

const UNIQUE_VIOLATION = "23505";
const DEFAULT_MAX_CAMPAIGNS = 3;

type RunCampaign = { id: string; category: string; city: string; province_code: string | null; country_code: string; daily_new_leads: number; daily_prepare: number; min_score: number; daily_site_audits?: number | null };

async function runCampaign(db: Db, c: RunCampaign, search?: Search, audit?: Audit): Promise<{ run: CampaignRun; stop: boolean }> {
  const { data: row, error: lockError } = await db.from("automation_runs").insert({ campaign_id: c.id }).select("id").single();
  const empty = { campaignId: c.id, found: 0, inserted: 0, audited: 0, prepared: 0, costUsd: 0 };
  // El índice único deja una sola corrida «running» por campaña: la segunda se saltea.
  if (lockError?.code === UNIQUE_VIOLATION) return { run: { ...empty, status: "skipped" }, stop: false };
  if (lockError || !row) return { run: { ...empty, status: "failed", error: "No se pudo abrir la corrida." }, stop: false };

  let d: DiscoverResult = { status: "failed", found: 0, inserted: 0 };
  let a: AuditResult | null = null;
  let p: PrepareResult | null = null;
  let status: RunStatus;
  let error: string | undefined;
  try {
    d = await discover(db, c, search);
    // Revisar webs antes de preparar: una web vieja sube el score y entra antes a la cola de demos.
    a = d.status === "failed" || !c.daily_site_audits ? null : await auditSites(db, c, audit);
    // Aunque hoy no haya leads nuevos, se preparan los pendientes de días anteriores.
    p = d.status === "failed" ? null : await prepare(db, c);
    status = d.status === "failed" ? "failed" : d.status === "partial" || a?.failed || p?.status !== "ok" ? "partial" : "ok";
    error = [d.error, a?.error, p?.error].filter(Boolean).join(" | ") || undefined;
  } catch (e) {
    status = "failed";
    error = e instanceof Error ? e.message : "Error inesperado.";
  }

  const run: CampaignRun = {
    campaignId: c.id,
    status,
    found: d.found,
    inserted: d.inserted,
    audited: a?.audited ?? 0,
    prepared: p?.prepared ?? 0,
    costUsd: p?.costUsd ?? 0,
    error: error?.slice(0, 500),
  };
  await db
    .from("automation_runs")
    .update({ status, found: run.found, inserted: run.inserted, audited: run.audited, prepared: run.prepared, cost_usd: run.costUsd, error: run.error ?? null, finished_at: new Date().toISOString() })
    .eq("id", row.id);
  await db.from("campaigns").update({ last_run_at: new Date().toISOString() }).eq("id", c.id);
  // Fallo de la base en «preparar»: no tiene sentido seguir con otras campañas.
  return { run, stop: p?.status === "stopped" };
}

export async function runBatch(
  db: Db,
  opts: { search?: Search; audit?: Audit; maxCampaigns?: number } = {},
): Promise<BatchResult> {
  // Falla cerrado: sin fila de ajustes o con el interruptor activo no se hace nada.
  const { data: settings, error: sErr } = await db.from("app_settings").select("automation_paused").maybeSingle();
  if (sErr) return { status: "error", runs: [], error: sErr.message };
  if (!settings || settings.automation_paused !== false) return { status: "paused", runs: [] };

  const { data: campaigns, error } = await db
    .from("campaigns")
    .select("id,category,city,province_code,country_code,daily_new_leads,daily_prepare,daily_site_audits,min_score")
    .eq("active", true)
    .order("last_run_at", { ascending: true, nullsFirst: true })
    .limit(opts.maxCampaigns ?? DEFAULT_MAX_CAMPAIGNS);
  if (error) return { status: "error", runs: [], error: error.message };

  const runs: CampaignRun[] = [];
  for (const c of campaigns ?? []) {
    const { run, stop } = await runCampaign(db, c, opts.search, opts.audit);
    runs.push(run);
    if (stop) break;
  }
  return { status: "done", runs };
}
