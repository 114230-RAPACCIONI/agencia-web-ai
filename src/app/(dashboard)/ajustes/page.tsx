import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { setOutreachPaused } from "./actions";

export default async function SettingsPage() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase
    .from("app_settings")
    .select("outreach_paused,monthly_ai_budget_usd")
    .single();
  const paused = data?.outreach_paused ?? true;

  return (
    <div className="max-w-5xl space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">Ajustes</h1>
      <section className="panel space-y-3 p-6">
        <h2 className="text-lg font-semibold">Envío de mensajes</h2>
        <p className="text-sm text-muted-foreground">
          Estado: {paused ? "pausado" : "activo"}. Aun activo, cada mensaje
          necesita una aprobación registrada.
        </p>
        <form action={setOutreachPaused.bind(null, !paused)}>
          <Button type="submit" variant={paused ? "default" : "outline"}>
            {paused ? "Reanudar envíos" : "Pausar envíos"}
          </Button>
        </form>
      </section>
      <p className="text-sm text-muted-foreground">
        Presupuesto IA mensual: USD {data?.monthly_ai_budget_usd ?? "—"}
      </p>
    </div>
  );
}
