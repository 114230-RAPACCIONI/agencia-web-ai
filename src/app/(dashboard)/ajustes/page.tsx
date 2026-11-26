import Link from "next/link";
import { ActionSwitch } from "@/components/dashboard/action-switch";
import { PageHeader } from "@/components/dashboard/page-header";
import { Stat, StatGroup } from "@/components/dashboard/stat";
import { requireAdmin } from "@/lib/auth";
import { approvalTabHref } from "@/lib/ui/approvals";
import { aiBudget, monthStartUtc, usd } from "@/lib/ui/settings";
import { when } from "@/lib/ui/today";
import { cn } from "@/lib/utils";
import { setOutreachPaused } from "./actions";

const requestTime = () => Date.now();

const alert = "rounded-control border border-danger-line bg-danger-bg px-4 py-3 text-sm font-semibold text-danger";
const dateFmt = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", timeZone: "America/Argentina/Buenos_Aires" });
const utcFmt = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", timeZone: "UTC" });
const monthFmt = new Intl.DateTimeFormat("es-AR", { month: "long", timeZone: "UTC" });
const day = (t: number) => dateFmt.format(t).replace(".", "");
/** El corte del mes es UTC: el 1 a las 00:00 UTC todavía es el 30 en Argentina. */
const resetDay = (t: number) => utcFmt.format(t).replace(".", "");

export default async function SettingsPage() {
  const { supabase } = await requireAdmin();
  const now = requestTime();
  const [settings, usage, lastChange] = await Promise.all([
    supabase.from("app_settings").select("outreach_paused,monthly_ai_budget_usd").single(),
    supabase
      .from("ai_usage")
      .select("purpose,cost_usd,created_at")
      .gte("created_at", new Date(monthStartUtc(now, -1)).toISOString())
      .limit(10000),
    supabase
      .from("audit_events")
      .select("action,created_at")
      .in("action", ["outreach.paused", "outreach.resumed"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const paused = settings.data?.outreach_paused ?? true;
  const b = settings.error ? null : aiBudget(settings.data?.monthly_ai_budget_usd, usage.data ?? [], now);
  const change = lastChange.data;
  const tight = !!b && (b.reached || b.capAt !== null);
  const month = monthFmt.format(now);

  return (
    <>
      <PageHeader title="Ajustes" subtitle={<p>Lo que frena o habilita al panel entero.</p>} />

      <div className="grid max-w-[1120px] items-start gap-5 lg:grid-cols-2">
        <section aria-labelledby="envios-h" className="panel grid gap-4 px-5 pt-4 pb-5">
          {settings.error ? (
            <>
              <h2 id="envios-h" className="text-[15px] font-bold">
                Envío de mensajes
              </h2>
              <p role="alert" className={alert}>
                No se pudo leer el ajuste. Mientras tanto se trata como pausado: no se ofrece mandar nada.
              </p>
            </>
          ) : (
            <>
              <div className="flex items-start gap-3">
                <ActionSwitch checked={!paused} action={setOutreachPaused.bind(null, !paused)} labelledBy="envios-h" describedBy="envios-estado" />
                <div className="grid gap-0.5 pt-2">
                  <h2 id="envios-h" className="text-[15px] font-bold">
                    Envío de mensajes
                  </h2>
                  <p id="envios-estado" className={cn("text-xl leading-tight font-bold tracking-[-0.01em]", paused && "text-urgent")}>
                    {paused ? "Pausados" : "Activos"}
                  </p>
                </div>
              </div>
              <p className="max-w-[60ch] text-sm text-ink-2">
                {paused
                  ? "No se puede mandar ningún mensaje, aunque esté firmado. Los firmados esperan en "
                  : "Podés mandar los mensajes firmados. Igual, cada uno necesita tu firma y lo abrís vos para mandarlo, desde "}
                <Link href={approvalTabHref("mandar")} className="font-semibold text-toldo underline underline-offset-3">
                  Aprobaciones › Mandar
                </Link>
                .
              </p>
              {change && (
                <p className="text-[13px] text-ink-2">
                  Último cambio: {change.action === "outreach.paused" ? "los pausaste" : "los activaste"} {when(change.created_at, now)}.
                </p>
              )}
            </>
          )}
        </section>

        <section aria-labelledby="ia-h" className="panel grid gap-4 px-5 pt-4 pb-5">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h2 id="ia-h" className="text-[15px] font-bold">
              Presupuesto de IA
            </h2>
            <p className="text-[13px] text-ink-2 first-letter:uppercase">{month}</p>
          </div>
          {!b ? (
            <p role="alert" className={alert}>
              No se pudo leer el tope mensual. Recargá la página.
            </p>
          ) : usage.error ? (
            <>
              <p className="text-sm">
                Tope mensual: <b className="tabular-nums">{usd(b.budget)}</b>
              </p>
              <p role="alert" className={alert}>
                No se pudo leer el gasto del mes. Recargá la página.
              </p>
            </>
          ) : (
            <>
              <div className="grid gap-2">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className={cn("text-[28px] leading-tight font-bold tracking-[-0.02em] tabular-nums", tight && "text-urgent")}>{usd(b.spent)}</span>
                  <span className="text-sm text-ink-2 tabular-nums">de {usd(b.budget)}</span>
                </p>
                <div
                  role="meter"
                  aria-labelledby="ia-h"
                  aria-valuemin={0}
                  aria-valuemax={b.budget}
                  aria-valuenow={Math.min(b.spent, b.budget)}
                  aria-valuetext={`${usd(b.spent)} de ${usd(b.budget)}`}
                  className="relative h-3 overflow-hidden rounded-full bg-track"
                >
                  <span className={cn("absolute inset-y-0 left-0 rounded-full", tight ? "bg-urgent" : "bg-ink")} style={{ width: `${b.ratio * 100}%` }} />
                  {b.projected !== null && b.budget > 0 && b.projected > b.spent && (
                    <span
                      aria-hidden
                      className="absolute inset-y-0 w-0.5 bg-ink-2"
                      style={{ left: `min(calc(100% - 2px), ${(b.projected / b.budget) * 100}%)` }}
                    />
                  )}
                </div>
                <p className={cn("text-sm", tight ? "font-semibold text-urgent" : "text-ink-2")}>
                  {b.reached
                    ? `Se llegó al tope: la IA no escribe ni diseña demos hasta el ${resetDay(b.resetAt)}.`
                    : b.capAt !== null
                      ? `A este ritmo llegás al tope el ${day(b.capAt)}, antes de fin de mes.`
                      : b.projected !== null
                        ? `A este ritmo cerrás el mes en ${usd(b.projected)} (la raya en la barra).`
                        : b.spent === 0
                          ? "Todavía no se usó la IA este mes."
                          : "Con pocos días de mes todavía no se puede estimar el cierre."}
                </p>
              </div>

              <StatGroup className="grid-cols-3 gap-x-4 sm:grid-cols-3">
                <Stat label="Quedan" value={usd(b.remaining)} className="[&_dd]:text-lg md:[&_dd]:text-xl" />
                <Stat label="Mes pasado" value={usd(b.lastMonth)} className="[&_dd]:text-lg md:[&_dd]:text-xl" />
                <Stat label="Vuelve a cero" value={resetDay(b.resetAt)} className="[&_dd]:text-lg md:[&_dd]:text-xl" />
              </StatGroup>

              {b.byPurpose.length > 0 && (
                <table className="w-full text-sm">
                  <caption className="mb-1 text-left text-[13px] text-ink-2">En qué se usó este mes</caption>
                  <thead className="sr-only">
                    <tr>
                      <th scope="col">Uso</th>
                      <th scope="col">Veces</th>
                      <th scope="col">Costo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line border-y border-line">
                    {b.byPurpose.map((p) => (
                      <tr key={p.purpose}>
                        <th scope="row" className="py-2 text-left font-normal">
                          {p.label}
                        </th>
                        <td className="py-2 text-right text-[13px] text-ink-2 tabular-nums">{p.count === 1 ? "1 vez" : `${p.count} veces`}</td>
                        <td className="w-28 py-2 text-right font-semibold tabular-nums">{usd(p.cost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <p className="text-[13px] text-ink-2">
                El tope no se cambia desde el panel: se edita en la base de datos, en los ajustes de la app. El mes se cuenta en UTC.
              </p>
            </>
          )}
        </section>
      </div>
    </>
  );
}
