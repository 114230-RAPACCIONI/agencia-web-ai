import Link from "next/link";
import { notFound } from "next/navigation";
import { DemoRenderer } from "@/components/demo/render";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { parseDemoContent } from "@/lib/demos/content";
import { demoStatusLabel } from "@/lib/demos/status";
import {
  decideApproval,
  generateContent,
  importContent,
  publishDemo,
  regenerateLink,
  assignTemplate,
  requestApproval,
  revokeDemo,
  saveContent,
} from "./actions";
import { buildCopyPrompt } from "@/lib/ai/demo-copy";
import { fetchActiveLessons } from "@/lib/ai/lessons";
import { templateById, templateForCategory } from "@/lib/demos/templates";
import { ContentForm, CopyImport } from "./content-form";
import { LinkPanel } from "./publish-panel";
import {
  decideSendApproval,
  draftMessage,
  requestSendApproval,
  saveMessage,
  sendMessage,
} from "./outreach-actions";
import { EditMessage, SendButton } from "./outreach-panel";
import { CHANNELS } from "@/lib/outreach/message";

const CHANNEL_LABEL = { whatsapp: "WhatsApp", email: "Email" } as const;
const MSG_LABEL: Record<string, string> = {
  draft: "Borrador",
  pending_approval: "Pendiente de aprobación",
  sent: "Enviado",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function DemoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase } = await requireAdmin();
  const { data: demo } = await supabase
    .from("demos")
    .select("id,status,template,design_spec,content,ai_draft,expires_at,lead_id,view_count,last_viewed_at,leads(id,business_name,category,city,region,address,phone)")
    .eq("id", id)
    .maybeSingle();
  if (!demo) notFound();

  const content = parseDemoContent(demo.content);

  const { data: convs } =
    demo.status === "published"
      ? await supabase
          .from("conversations")
          .select("channel,messages(id,status,body,direction,created_at)")
          .eq("lead_id", demo.lead_id)
      : { data: null };
  const { data: approvals } = await supabase
    .from("approvals")
    .select("message_id,status")
    .eq("lead_id", demo.lead_id)
    .eq("kind", "send_message")
    .is("consumed_at", null);
  const approvalOf = new Map(approvals?.map((x) => [x.message_id, x.status]));
  const latest = (channel: string) =>
    convs
      ?.find((c) => c.channel === channel)
      ?.messages.filter((m) => m.direction === "outbound")
      .sort((x, y) => y.created_at.localeCompare(x.created_at))[0];

  return (
    <div className="space-y-6">
      <Link href="/demos" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
        ← Demos
      </Link>
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-4xl font-semibold tracking-tight">
          {demo.leads?.business_name ?? "Demo"}
        </h1>
        <span className="chip">
          {demoStatusLabel(demo.status)}
        </span>
        <Link
          href={`/leads/${demo.lead_id}`}
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Ver prospecto
        </Link>
      </header>
      {demo.status === "published" && (
        <p className="text-sm text-muted-foreground">
          {demo.view_count > 0
            ? `Abierta ${demo.view_count} ${demo.view_count === 1 ? "vez" : "veces"}. Última: ${new Date(demo.last_viewed_at ?? "").toLocaleString("es-AR")}.`
            : "Todavía no la abrió nadie."}
        </p>
      )}

      <section
        aria-label="Acciones"
        className="panel space-y-3 p-6"
      >
        <h2 className="text-lg font-semibold">Flujo</h2>
        {demo.status === "draft" && !demo.template && (
          <div className="space-y-3">
            <p className="text-sm">
              <strong>Pendiente de diseño a medida.</strong> El rubro «{demo.leads?.category ?? "sin rubro"}» todavía no
              tiene plantilla propia. No se reusa la de otro rubro: se diseña una nueva con el flujo completo de{" "}
              <code>docs/DEMO_WORKFLOW.md</code>.
            </p>
            <p className="panel-quiet p-3 text-sm">
              Pedíselo a Claude Code:{" "}
              <code className="break-words">
                Diseñá la plantilla del rubro «{demo.leads?.category ?? ""}» para la demo de {demo.leads?.business_name ?? ""} siguiendo docs/DEMO_WORKFLOW.md
              </code>
            </p>
            {templateForCategory(demo.leads?.category ?? null) && (
              <form action={assignTemplate.bind(null, demo.id)}>
                <Button type="submit">Usar la plantilla del rubro (ya existe)</Button>
              </form>
            )}
          </div>
        )}
        {demo.status === "draft" && !!demo.template && (
          <>
            <p className="text-sm text-muted-foreground">
              {content.reviewed
                ? "Contenido revisado. Podés pedir la aprobación para publicar."
                : "Para pedir la aprobación, marcá el contenido como revisado y guardá."}
            </p>
            <form action={requestApproval.bind(null, demo.id)}>
              <Button type="submit" disabled={!content.reviewed}>
                Pedir aprobación
              </Button>
            </form>
          </>
        )}
        {demo.status === "pending_approval" && (
          <>
            <p className="text-sm text-muted-foreground">
              Revisá la vista previa. Al aprobar autorizás publicar exactamente
              este contenido; si cambia, la aprobación deja de valer.
            </p>
            <div className="flex flex-wrap gap-2">
              <form action={decideApproval.bind(null, demo.id, true)}>
                <Button type="submit">Aprobar</Button>
              </form>
              <form action={decideApproval.bind(null, demo.id, false)}>
                <Button type="submit" variant="outline">
                  Rechazar y volver a borrador
                </Button>
              </form>
            </div>
          </>
        )}
        {(demo.status === "approved" || demo.status === "published") && (
          <>
            <p className="text-sm text-muted-foreground">
              {demo.status === "approved"
                ? "Aprobada. Publicar genera un link con vencimiento de 14 días."
                : `Publicada${
                    demo.expires_at
                      ? ` hasta el ${new Date(demo.expires_at).toLocaleDateString("es-AR")}`
                      : ""
                  }. El link no se puede volver a ver; generá uno nuevo si lo perdiste.`}
            </p>
            {/* Mismo lugar en el árbol para approved y published: así el link recién creado sobrevive al refresco. */}
            <div className="flex flex-wrap items-start gap-3">
              <LinkPanel
                action={
                  demo.status === "approved"
                    ? publishDemo.bind(null, demo.id)
                    : regenerateLink.bind(null, demo.id)
                }
                label={demo.status === "approved" ? "Publicar" : "Generar link nuevo"}
                variant={demo.status === "approved" ? "default" : "outline"}
              />
              {demo.status === "published" && (
                <form action={revokeDemo.bind(null, demo.id)}>
                  <Button type="submit" variant="destructive">
                    Revocar
                  </Button>
                </form>
              )}
            </div>
          </>
        )}
        {(demo.status === "revoked" || demo.status === "expired") && (
          <p className="text-sm text-muted-foreground">
            Esta demo ya no es pública.
          </p>
        )}
      </section>

      {demo.status === "published" && (
        <section aria-label="Envío" className="panel space-y-4 p-6">
          <h2 className="text-lg font-semibold">Enviar al prospecto</h2>
          <p className="text-sm text-muted-foreground">
            Primer contacto: redactás, aprobás y se abre WhatsApp o el mail con el texto listo. El link
            se genera recién al enviar. Los envíos están pausados por defecto (Ajustes).
          </p>
          {CHANNELS.map((ch) => {
            const m = latest(ch);
            const ap = m ? approvalOf.get(m.id) : undefined;
            return (
              <div key={ch} className="space-y-2 border-t border-border pt-4">
                <div className="flex items-center gap-2">
                  <h3 className="font-medium">{CHANNEL_LABEL[ch]}</h3>
                  {m && (
                    <span className="chip">
                      {MSG_LABEL[m.status] ?? m.status}
                    </span>
                  )}
                </div>
                {(!m || m.status === "sent") && (
                  <SendButton
                    action={draftMessage.bind(null, demo.id, ch)}
                    label={m ? "Redactar otro mensaje" : "Redactar mensaje"}
                  />
                )}
                {m?.status === "draft" && (
                  <>
                    <EditMessage action={saveMessage.bind(null, demo.id, m.id)} body={m.body} />
                    <SendButton action={requestSendApproval.bind(null, demo.id, m.id)} label="Pedir aprobación" />
                  </>
                )}
                {m?.status === "pending_approval" && (
                  <>
                    <p className="panel-quiet whitespace-pre-wrap p-4 text-sm leading-relaxed">{m.body}</p>
                    {ap === "pending" && (
                      <div className="flex flex-wrap items-start gap-2">
                        <SendButton action={decideSendApproval.bind(null, demo.id, m.id, true)} label="Aprobar este texto" />
                        <SendButton action={decideSendApproval.bind(null, demo.id, m.id, false)} label="Rechazar y editar" variant="outline" />
                      </div>
                    )}
                    {ap === "approved" && (
                      <SendButton action={sendMessage.bind(null, demo.id, m.id)} label="Preparar y marcar enviado" />
                    )}
                  </>
                )}
                {m?.status === "sent" && (
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground">{m.body}</p>
                )}
              </div>
            );
          })}
        </section>
      )}

      {demo.status === "draft" && (
        <>
          {demo.leads && (
            <CopyImport
              action={importContent.bind(null, demo.id)}
              generate={generateContent.bind(null, demo.id)}
              prompt={buildCopyPrompt(
                demo.leads,
                templateById(demo.template)?.sampleServices ?? [],
                await fetchActiveLessons(supabase, demo.leads.category),
              )}
            />
          )}
          {/* key: al regenerar, el formulario se remonta con los valores nuevos. */}
          <ContentForm
            key={JSON.stringify(content)}
            action={saveContent.bind(null, demo.id)}
            content={content}
            hasAiDraft={demo.ai_draft != null}
          />
        </>
      )}

      <section aria-label="Vista previa" className="space-y-2">
        <h2 className="text-lg font-semibold">Vista previa</h2>
        <div className="panel overflow-hidden border border-border">
          {demo.template || demo.design_spec ? (
            <DemoRenderer template={demo.template} content={demo.content} designSpec={demo.design_spec} />
          ) : (
            <p className="p-6 text-sm text-muted-foreground">La vista previa aparece cuando se diseñe la plantilla del rubro.</p>
          )}
        </div>
      </section>
    </div>
  );
}
