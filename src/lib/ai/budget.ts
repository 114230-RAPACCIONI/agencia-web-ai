import type { Db } from "@/lib/supabase/db";
import { costUsd } from "./pricing";
import type { ClaudeUsage } from "./claude";
import { AiError } from "./claude";

function monthStartIso(now = new Date()): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

/** Corta antes de llamar a la API si el gasto del mes ya llegó al tope de `app_settings`. */
/** Tope mensual alcanzado: quien procesa en tanda corta todo, no solo el lead actual. */
export class BudgetError extends AiError {}

export async function assertBudget(supabase: Db): Promise<void> {
  const [{ data: settings }, { data: rows }] = await Promise.all([
    supabase.from("app_settings").select("monthly_ai_budget_usd").maybeSingle(),
    supabase.from("ai_usage").select("cost_usd").gte("created_at", monthStartIso()).limit(10000),
  ]);
  const budget = Number(settings?.monthly_ai_budget_usd ?? 0);
  const spent = (rows ?? []).reduce((sum, r) => sum + Number(r.cost_usd), 0);
  if (spent >= budget) {
    throw new BudgetError(
      `Se alcanzó el tope mensual de IA (USD ${spent.toFixed(2)} de ${budget.toFixed(2)}).`,
    );
  }
}

export async function recordUsage(
  supabase: Db,
  args: { leadId: string; purpose: string; model: string; usage: ClaudeUsage },
): Promise<number> {
  const cost = costUsd(args.model, args.usage.inputTokens, args.usage.outputTokens);
  await supabase.rpc("record_ai_usage", {
    p_lead_id: args.leadId,
    p_purpose: args.purpose,
    p_model: args.model,
    p_input_tokens: args.usage.inputTokens,
    p_output_tokens: args.usage.outputTokens,
    p_cost_usd: cost,
  });
  return cost;
}
