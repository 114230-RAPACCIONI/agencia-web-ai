import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { demoStatusLabel } from "@/lib/demos/status";
import { CATEGORY_SUGGESTIONS, templateForCategory } from "@/lib/demos/templates";
import type { WebProfile } from "@/lib/leads/profile";
import { scoreParts, webSignalsFrom } from "@/lib/leads/score";
import { LEAD_STATUSES, statusLabel } from "@/lib/leads/status";
import { createDemo } from "../../demos/actions";
import { channelLabel } from "@/lib/leads/reply";
import { analyzeWebsite, registerReply, setMeeting, suppressLead, updateCategory, updateLeadStatus } from "./actions";
import { ReplyForm, SuppressForm } from "./reply-forms";
import { createProject, decideTermsApproval, requestTermsApproval, setProjectStatus } from "./project-actions";
import { ProjectForm } from "./project-form";
import { StatusForm } from "./status-form";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function signalText<T>(s: { value: T | null; confidence: string } | undefined, fmt: (v: T) => string) {
  if (!s || s.value == null || s.confidence === "invalid") return "sin dato";
  return s.confidence === "verified" ? fmt(s.value) : `${fmt(s.value)} (estimado)`;
}

export default async function LeadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase } = await requireAdmin();
  const { data: lead } = await supabase
    .from("leads")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!lead) notFound();
  const { data: demos } = await supabase
    .from("demos")
    .select("id,status,created_at")
    .eq("lead_id", id)
    .order("created_at", { ascending: false });
  const { data: convs } = await supabase
    .from("conversations")
    .select("channel,messages(id,direction,status,body,sent_at,created_at)")
    .eq("lead_id", id);
  const thread = (convs ?? [])
    .flatMap((c) => c.messages.map((m) => ({ ...m, channel: c.channel })))
    .filter((m) => m.status === "sent" || m.status === "received")
    .sort((a, b) => (a.sent_at ?? a.created_at).localeCompare(b.sent_at ?? b.created_at));
  const { data: projects } = await supabase
    .from("projects")
    .select("id,name,status,price_amount,currency,notes,created_at")
    .eq("lead_id", id)
    .order("created_at", { ascending: false });
  const { data: termsApprovals } = await supabase
    .from("approvals")
    .select("project_id,status,consumed_at,expires_at")
    .eq("lead_id", id)
    .eq("kind", "accept_terms")
    .order("requested_at", { ascending: false });
  const termsOf = new Map<string, string>();
  for (const x of termsApprovals ?? []) {
    if (!x.project_id || termsOf.has(x.project_id)) continue;
    const live = x.status === "approved" && !x.consumed_at && new Date(x.expires_at) > new Date();
    termsOf.set(x.project_id, live ? "approved" : x.status === "pending" ? "pending" : "none");
  }
  const { data: research } = await supabase
    .from("lead_research")
    .select("data,created_at")
    .eq("lead_id", id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const profile = research?.data as WebProfile | undefined;
  const web = webSignalsFrom(profile);
  const template = templateForCategory(lead.category);

  const fields: [string, string | null][] = [
    ["Rubro", lead.category],
    ["Ciudad", lead.city],
    ["Provincia", lead.region],
    ["Dirección", lead.address],
    ["Teléfono", lead.phone],
    ["Email", lead.email],
    ["Sitio actual", lead.website_url],
    ["Origen", lead.source],
    ["País", lead.country_code],
    ["Score", lead.score == null ? null : String(lead.score)],
  ];

  return (
    <div className="max-w-5xl space-y-6">
      <Link href="/leads" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
        ← Prospectos
      </Link>
      <h1 className="text-4xl font-semibold tracking-tight">
        {lead.business_name}
      </h1>

      <dl className="panel grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
        {fields.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className="text-sm">{v ?? "—"}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="score-h" className="panel p-6">
        <h2 id="score-h" className="mb-3 text-base font-semibold">
          Score {lead.score ?? "—"}
        </h2>
        <ul className="space-y-1 text-sm">
          {scoreParts({ ...lead, web }).map((p) => (
            <li key={p.label} className={p.earned ? "" : "text-muted-foreground"}>
              {p.earned ? `+${p.points}` : "  0"} · {p.label}
            </li>
          ))}
        </ul>
      </section>

      {lead.website_url && (
        <section aria-labelledby="web-h" className="panel space-y-3 p-6">
          <h2 id="web-h" className="text-base font-semibold">
            Web actual
          </h2>
          {profile ? (
            <ul className="space-y-1 text-sm">
              {profile.error ? (
                <li className="text-muted-foreground">No se pudo analizar ({String(profile.error)}).</li>
              ) : (
                <>
                  <li>HTTPS: {signalText(profile.https, (v) => (v ? "sí" : "no"))}</li>
                  <li>Adaptada a celular: {signalText(profile.responsive, (v) => (v ? "sí" : "no"))}</li>
                  <li>Respuesta: {signalText(profile.response_ms, (v) => `${v} ms`)}</li>
                  <li>Última actualización visible: {signalText(profile.stale_year, (v) => String(v))}</li>
                  <li>Actualización del sitemap: {signalText(profile.sitemap_lastmod, (v) => String(v))}</li>
                  {profile.signals && (
                    <>
                      <li>Schema SEO: {signalText(profile.signals.schema_markup, (v) => (v ? "sí" : "no"))}</li>
                      <li>Google Ads/GA: {signalText(profile.signals.google_ads, (v) => (v ? "sí" : "no"))}</li>
                      <li>Píxel de Meta: {signalText(profile.signals.meta_pixel, (v) => (v ? "sí" : "no"))}</li>
                      <li>
                        Agencia actual:{" "}
                        {profile.signals.incumbent_agency.value ? (
                          <a
                            href={profile.signals.incumbent_agency.value.url}
                            target="_blank"
                            rel="noopener nofollow"
                            className="hover:underline"
                          >
                            {profile.signals.incumbent_agency.value.name}
                          </a>
                        ) : (
                          "sin dato"
                        )}
                      </li>
                      <li>Email publicado en la web: {signalText(profile.signals.contact_email, (v) => v)}</li>
                    </>
                  )}
                  <li>Bloquea rastreadores de IA: {signalText(profile.ai_crawlers_blocked, (v) => (v ? "sí" : "no"))}</li>
                </>
              )}
              <li className="text-xs text-muted-foreground">
                Analizada el {new Date(research!.created_at).toLocaleString("es-AR")}. «Estimado» no suma al score.
              </li>
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Todavía no se analizó.</p>
          )}
          <form action={analyzeWebsite.bind(null, lead.id)}>
            <Button type="submit" variant="outline">
              Analizar web
            </Button>
          </form>
        </section>
      )}

      {lead.notes && (
        <section className="space-y-1">
          <h2 className="text-lg font-semibold">Notas</h2>
          <p className="whitespace-pre-wrap text-sm">{lead.notes}</p>
        </section>
      )}

      <section
        aria-label="Demos"
        className="panel space-y-3 p-6"
      >
        <h2 className="text-lg font-semibold">Demos</h2>
        {demos?.length ? (
          <ul className="divide-y divide-border text-sm">
            {demos.map((d) => (
              <li key={d.id} className="flex items-center justify-between py-2">
                <Link href={`/demos/${d.id}`} className="hover:underline">
                  {new Date(d.created_at).toLocaleDateString("es-AR")}
                </Link>
                <span className="chip">
                  {demoStatusLabel(d.status)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Sin demos.</p>
        )}
        {template ? (
          <form action={createDemo.bind(null, lead.id)}>
            <Button type="submit" variant="outline">
              Crear demo ({template.label})
            </Button>
          </form>
        ) : (
          <form action={updateCategory.bind(null, lead.id)} className="space-y-2">
            <p className="text-sm text-muted-foreground">
              {lead.category
                ? `No hay plantilla para el rubro «${lead.category}».`
                : "El prospecto no tiene rubro."}{" "}
              Elegí uno con plantilla para crear la demo.
            </p>
            <div className="flex flex-wrap items-end gap-2">
              <input name="category" list="rubros" required placeholder="Rubro" aria-label="Rubro" className="field w-64" />
              <datalist id="rubros">
                {CATEGORY_SUGGESTIONS.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <Button type="submit" variant="outline">Cambiar rubro</Button>
            </div>
          </form>
        )}
      </section>

      <form
        action={updateLeadStatus.bind(null, lead.id)}
        className="panel flex flex-wrap items-end gap-2 p-6"
      >
        <label className="space-y-1 text-sm">
          <span className="block text-xs text-muted-foreground">Estado</span>
          <select
            key={lead.status}
            name="status"
            defaultValue={lead.status}
            className="field"
          >
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit">Guardar</Button>
      </form>

      <form action={setMeeting.bind(null, lead.id, !lead.meeting_at)} className="panel flex flex-wrap items-center gap-3 p-6">
        <p className="text-sm">
          {lead.meeting_at
            ? `Reunión registrada el ${new Date(lead.meeting_at).toLocaleDateString("es-AR")}`
            : "Sin reunión registrada"}
        </p>
        <Button type="submit" variant="outline">
          {lead.meeting_at ? "Quitar reunión" : "Registrar reunión"}
        </Button>
      </form>

      <section aria-label="Conversación" className="panel space-y-4 p-6">
        <h2 className="text-lg font-semibold">Conversación</h2>
        {thread.length ? (
          <ul className="space-y-3 text-sm">
            {thread.map((m) => (
              <li key={m.id} className="space-y-1">
                <p className="text-xs text-muted-foreground">
                  {m.direction === "inbound" ? "Respondió" : "Enviamos"} · {channelLabel(m.channel)} ·{" "}
                  {new Date(m.sent_at ?? m.created_at).toLocaleString("es-AR")}
                </p>
                <p className="whitespace-pre-wrap">{m.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Todavía no hay mensajes.</p>
        )}
        <ReplyForm action={registerReply.bind(null, lead.id)} />
      </section>

      <section aria-label="Proyecto" className="panel space-y-4 p-6">
        <h2 className="text-lg font-semibold">Propuesta y proyecto</h2>
        {projects?.length ? (
          <ul className="divide-y divide-border text-sm">
            {projects.map((p) => (
              <li key={p.id} className="space-y-2 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-medium">{p.name}</p>
                  <p className="tabular-nums">
                    {p.currency} {Number(p.price_amount ?? 0).toLocaleString("es-AR")}
                  </p>
                </div>
                {p.notes && <p className="whitespace-pre-wrap text-muted-foreground">{p.notes}</p>}
                {p.status === "proposal" && (
                  <div className="flex flex-wrap items-center gap-2">
                    {termsOf.get(p.id) === "approved" ? (
                      <p className="text-muted-foreground">Condiciones aprobadas: ya podés pasarlo a «En curso».</p>
                    ) : termsOf.get(p.id) === "pending" ? (
                      <>
                        <p className="text-muted-foreground">Condiciones por aprobar (el cliente las aceptó):</p>
                        <form action={decideTermsApproval.bind(null, lead.id, p.id, true)}>
                          <Button type="submit">Aprobar condiciones</Button>
                        </form>
                        <form action={decideTermsApproval.bind(null, lead.id, p.id, false)}>
                          <Button type="submit" variant="outline">
                            Rechazar
                          </Button>
                        </form>
                      </>
                    ) : (
                      <form action={requestTermsApproval.bind(null, lead.id, p.id)}>
                        <Button type="submit" variant="outline">
                          Pedir aprobación de condiciones
                        </Button>
                      </form>
                    )}
                  </div>
                )}
                <StatusForm action={setProjectStatus.bind(null, lead.id, p.id)} name={p.name} status={p.status} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Todavía no hay propuesta.</p>
        )}
        <ProjectForm action={createProject.bind(null, lead.id)} />
        <p className="text-xs text-muted-foreground">
          La propuesta se manda fuera de la app. Cuando el cliente acepta, aprobá las condiciones y pasá el proyecto a «En curso»: el prospecto queda Ganado. Sin esa aprobación la base no deja avanzar.
        </p>
      </section>

      <section aria-label="Baja" className="panel p-6">
        <SuppressForm action={suppressLead.bind(null, lead.id)} />
      </section>
    </div>
  );
}
