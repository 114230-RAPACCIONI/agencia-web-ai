import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Globe,
  Sparkles,
  Users,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { LEAD_STATUSES, statusLabel } from "@/lib/leads/status";

async function count(
  q: PromiseLike<{ count: number | null }>,
): Promise<number> {
  return (await q).count ?? 0;
}

export default async function HomePage() {
  const { supabase } = await requireAdmin();
  const head = { count: "exact", head: true } as const;
  const [total, fresh, ready, pendingApprovals, settings, recent, byStatus] =
    await Promise.all([
      count(supabase.from("leads").select("id", head)),
      count(supabase.from("leads").select("id", head).eq("status", "new")),
      count(supabase.from("leads").select("id", head).eq("status", "demo_ready")),
      count(supabase.from("approvals").select("id", head).eq("status", "pending")),
      supabase.from("app_settings").select("outreach_paused").single(),
      supabase
        .from("leads")
        .select("id,business_name,status,city")
        .order("created_at", { ascending: false })
        .limit(5),
      supabase.from("leads").select("status").limit(1000),
    ]);

  const metrics = [
    { label: "Prospectos", value: total, icon: Users },
    { label: "Nuevos", value: fresh, icon: Sparkles },
    { label: "Demos listas", value: ready, icon: Globe },
    { label: "Por aprobar", value: pendingApprovals, icon: CheckCircle2 },
  ];

  const tally = new Map<string, number>();
  for (const r of byStatus.data ?? []) {
    tally.set(r.status, (tally.get(r.status) ?? 0) + 1);
  }
  const counted = byStatus.data?.length ?? 0;
  const pipeline = LEAD_STATUSES.map((s) => ({
    status: s,
    n: tally.get(s) ?? 0,
  }));
  const paused = !!settings.data?.outreach_paused;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-4xl font-semibold tracking-tight">Inicio</h1>
        <p className="mt-1 text-muted-foreground">
          {pendingApprovals > 0
            ? `${pendingApprovals} ${pendingApprovals === 1 ? "aprobación espera" : "aprobaciones esperan"} tu decisión.`
            : "No hay aprobaciones pendientes."}
        </p>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-6">
          <section
            aria-label="Resumen"
            className="panel grid grid-cols-2 gap-x-4 gap-y-6 p-6 lg:grid-cols-4"
          >
            {metrics.map((m) => (
              <div key={m.label} className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white/80 text-copper-ink shadow-[0_8px_18px_-10px_rgba(110,70,45,0.5)]"
                >
                  <m.icon className="size-5" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm text-muted-foreground">{m.label}</p>
                  <p className="text-2xl font-semibold tabular-nums">{m.value}</p>
                </div>
              </div>
            ))}
          </section>

          <section aria-label="Últimos prospectos" className="panel flex-1 p-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xl font-semibold">Últimos prospectos</h2>
              <Link
                href="/leads"
                className="inline-flex items-center gap-1 text-sm font-medium text-copper-ink hover:underline"
              >
                Ver todos <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </div>
            {recent.data?.length ? (
              <ul className="-mx-3">
                {recent.data.map((l) => (
                  <li key={l.id}>
                    <Link
                      href={`/leads/${l.id}`}
                      className="flex items-center justify-between gap-3 rounded-control px-3 py-3 text-sm transition-colors duration-150 hover:bg-white/55"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium">
                          {l.business_name}
                        </span>
                        {l.city && (
                          <span className="block truncate text-muted-foreground">
                            {l.city}
                          </span>
                        )}
                      </span>
                      <span className="chip">{statusLabel(l.status)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-4 text-sm text-muted-foreground">
                Sin prospectos todavía.{" "}
                <Link href="/leads/new" className="font-medium text-copper-ink underline">
                  Agregar prospectos
                </Link>
              </p>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section aria-label="Envíos" className="panel-dark p-6">
            <h2 className="text-xl font-semibold">Envíos</h2>
            <p className="mt-4 flex items-center gap-2 text-sm text-white/70">
              <span
                aria-hidden
                className={`size-2 rounded-full ${paused ? "bg-white/40" : "bg-[#f0a56e]"}`}
              />
              {paused ? "Pausados" : "Activos"}
            </p>
            <p className="mt-6 text-5xl font-semibold tabular-nums">
              {pendingApprovals}
            </p>
            <p className="mt-1 text-sm text-white/70">
              {pendingApprovals === 1 ? "aprobación pendiente" : "aprobaciones pendientes"}
            </p>
          </section>

          <section aria-label="Pipeline" className="space-y-1.5">
            <h2 className="px-1 pb-1.5 text-xl font-semibold">Pipeline</h2>
            {pipeline.map(({ status, n }) => {
              const pct = counted ? (n / counted) * 100 : 0;
              return (
                <div
                  key={status}
                  className="panel-quiet relative isolate flex items-center justify-between overflow-hidden px-4 py-2 text-sm"
                >
                  <span
                    aria-hidden
                    className="absolute inset-y-0 left-0 -z-10 bg-[image:var(--grad-copper-x)] opacity-25"
                    style={{ width: `${pct}%` }}
                  />
                  <span>{statusLabel(status)}</span>
                  <span className="tabular-nums">
                    <span className="font-semibold">{n}</span>
                    <span className="ml-2 text-copper-ink">{pct.toFixed(1)}%</span>
                  </span>
                </div>
              );
            })}
          </section>
        </div>
      </div>
    </div>
  );
}
