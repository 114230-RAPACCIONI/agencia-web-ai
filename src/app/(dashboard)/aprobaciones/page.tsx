import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { parseDemoContent } from "@/lib/demos/content";
import { SendButton } from "../demos/[id]/outreach-panel";
import { sendMessage } from "../demos/[id]/outreach-actions";
import { bulkDecideDemos, bulkDecideMessages, bulkPublishDemos } from "./actions";
import { BulkForm } from "./bulk-form";

const LIMIT = 50;

function Section({ title, hint, count, children }: { title: string; hint: string; count: number; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-xl font-semibold">
          {title} <span className="chip">{count}</span>
        </h2>
        <p className="text-sm text-muted-foreground">{hint}</p>
      </div>
      {children}
    </section>
  );
}

/** Vigente: no consumida ni vencida. */
function isLive(a: { consumed_at: string | null; expires_at: string }): boolean {
  return !a.consumed_at && new Date(a.expires_at).getTime() > Date.now();
}

export default async function AprobacionesPage() {
  const { supabase } = await requireAdmin();

  const [drafts, pending, approved, messages] = await Promise.all([
    supabase.from("demos").select("id,content,leads(business_name)").eq("status", "draft").order("created_at").limit(100),
    supabase.from("demos").select("id,content,leads(business_name)").eq("status", "pending_approval").order("created_at").limit(LIMIT),
    supabase.from("demos").select("id,content,leads(business_name)").eq("status", "approved").order("created_at").limit(LIMIT),
    supabase
      .from("messages")
      .select("id,body,conversations(channel,lead_id,leads(business_name)),approvals(status,expires_at,consumed_at)")
      .eq("direction", "outbound")
      .eq("status", "pending_approval")
      .order("created_at")
      .limit(LIMIT),
  ]);

  const failed = [drafts, pending, approved, messages].some((r) => r.error);
  const toReview = (drafts.data ?? []).filter((d) => !parseDemoContent(d.content).reviewed);

  // El envío sale desde la demo publicada del mismo prospecto.
  const leadIds = [...new Set((messages.data ?? []).map((m) => m.conversations?.lead_id).filter((v): v is string => !!v))];
  const { data: published } = leadIds.length
    ? await supabase.from("demos").select("id,lead_id").eq("status", "published").in("lead_id", leadIds)
    : { data: [] };
  const demoByLead = new Map((published ?? []).map((d) => [d.lead_id, d.id]));

  const rows = (messages.data ?? []).flatMap((m) => {
    const lead = m.conversations?.lead_id;
    const demoId = lead ? demoByLead.get(lead) : undefined;
    if (!demoId) return [];
    const live = (m.approvals ?? []).find(isLive);
    return [{ m, demoId, state: live?.status === "approved" ? ("approved" as const) : live?.status === "pending" ? ("pending" as const) : ("none" as const) }];
  });
  const msgPending = rows.filter((r) => r.state === "pending");
  const msgReady = rows.filter((r) => r.state === "approved");

  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-semibold tracking-tight">Aprobaciones</h1>
      <p className="text-sm text-muted-foreground">
        Nada sale sin que lo apruebes acá. La base de datos vuelve a verificar cada aprobación al publicar o enviar.
      </p>

      {failed && (
        <p role="alert" className="text-sm text-destructive">
          No se pudo cargar parte de la bandeja. Recargá la página.
        </p>
      )}

      <Section
        title="Demos para revisar"
        hint="Las preparó el piloto automático. Hay que leer y corregir el texto una por una, y marcarlas como revisadas."
        count={toReview.length}
      >
        {toReview.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay demos esperando revisión.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {toReview.slice(0, LIMIT).map((d) => (
              <li key={d.id}>
                <Link href={`/demos/${d.id}`} className="hover:underline">
                  {d.leads?.business_name ?? "—"}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Demos para aprobar" hint="Ya revisadas. Al aprobar quedan listas para publicar." count={pending.data?.length ?? 0}>
        {!pending.data?.length ? (
          <p className="text-sm text-muted-foreground">No hay demos pendientes de aprobación.</p>
        ) : (
          <BulkForm
            action={bulkDecideDemos}
            legend="Demos pendientes de aprobación"
            buttons={[
              { value: "approve", label: "Aprobar" },
              { value: "reject", label: "Rechazar", variant: "outline" },
            ]}
            items={pending.data.map((d) => {
              const c = parseDemoContent(d.content);
              return {
                id: d.id,
                title: d.leads?.business_name ?? "—",
                children: (
                  <span className="block text-sm text-muted-foreground">
                    {c.tagline}{" "}
                    <Link href={`/demos/${d.id}`} className="underline">
                      ver demo
                    </Link>
                  </span>
                ),
              };
            })}
          />
        )}
      </Section>

      <Section title="Demos para publicar" hint="Aprobadas. Publicar genera el link; el mensaje arma uno nuevo al enviarse." count={approved.data?.length ?? 0}>
        {!approved.data?.length ? (
          <p className="text-sm text-muted-foreground">No hay demos aprobadas esperando publicación.</p>
        ) : (
          <BulkForm
            action={bulkPublishDemos}
            legend="Demos aprobadas"
            buttons={[{ value: "publish", label: "Publicar" }]}
            items={approved.data.map((d) => ({ id: d.id, title: d.leads?.business_name ?? "—" }))}
          />
        )}
      </Section>

      <Section title="Mensajes para aprobar" hint="Leé el texto completo antes de aprobar. Si lo editás después, la aprobación deja de valer." count={msgPending.length}>
        {!msgPending.length ? (
          <p className="text-sm text-muted-foreground">No hay mensajes pendientes de aprobación.</p>
        ) : (
          <BulkForm
            action={bulkDecideMessages}
            legend="Mensajes pendientes de aprobación"
            buttons={[
              { value: "approve", label: "Aprobar" },
              { value: "reject", label: "Rechazar", variant: "outline" },
            ]}
            items={msgPending.map(({ m, demoId }) => ({
              id: `${demoId}:${m.id}`,
              title: `${m.conversations?.leads?.business_name ?? "—"} · ${m.conversations?.channel ?? ""}`,
              children: <span className="block whitespace-pre-wrap text-sm text-muted-foreground">{m.body}</span>,
            }))}
          />
        )}
      </Section>

      <Section title="Mensajes aprobados para enviar" hint="Un toque por mensaje: se marca como enviado y se abre WhatsApp o el mail con el texto listo." count={msgReady.length}>
        {!msgReady.length ? (
          <p className="text-sm text-muted-foreground">No hay mensajes aprobados esperando envío.</p>
        ) : (
          <ul className="space-y-2">
            {msgReady.map(({ m, demoId }) => (
              <li key={m.id} className="panel space-y-2 p-3">
                <p className="font-medium">
                  {m.conversations?.leads?.business_name ?? "—"} · {m.conversations?.channel}
                </p>
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">{m.body}</p>
                <SendButton action={sendMessage.bind(null, demoId, m.id)} label="Enviar" />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
