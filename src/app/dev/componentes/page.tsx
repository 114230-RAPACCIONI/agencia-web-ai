import { notFound } from "next/navigation";
import { Check, Copy, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/dashboard/data-table";
import { EmptyState } from "@/components/dashboard/empty-state";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { FormField } from "@/components/dashboard/form-field";
import { FunnelChart } from "@/components/dashboard/funnel-chart";
import { NextAction } from "@/components/dashboard/next-action";
import { PageHeader } from "@/components/dashboard/page-header";
import { ScoreRamp } from "@/components/dashboard/score-ramp";
import { StackedBar } from "@/components/dashboard/stacked-bar";
import { Stat, StatGroup } from "@/components/dashboard/stat";
import { StatusBadge, ToneTag } from "@/components/dashboard/status-badge";
import { Stepper } from "@/components/dashboard/stepper";
import { Tabs } from "@/components/dashboard/tabs";
import { Thread } from "@/components/dashboard/thread";
import { Topbar } from "@/components/dashboard/topbar";
import { Vidriera } from "@/components/dashboard/vidriera";
import { panelFont } from "@/components/dashboard/font";
import { logout } from "@/app/(auth)/login/actions";
import { summarize } from "@/lib/metrics/funnel";
import { LEAD_STATUSES } from "@/lib/leads/status";
import { DEMO_STEPS, buttonVariantFor, demoNextAction, leadNextAction } from "@/lib/ui/next-action";
import { TONES } from "@/lib/ui/status-tone";

/** Muestrario de la base del sistema. Solo en desarrollo; datos de ejemplo. */

type Row = { id: string; name: string; city: string; category: string; score: number; status: string; when: string };

const ROWS: Row[] = [
  { id: "1", name: "Panadería La Espiga", city: "Rosario", category: "Panadería", score: 82, status: "demo_ready", when: "hoy" },
  { id: "2", name: "Ferretería Don Pedro e Hijos", city: "San Miguel de Tucumán", category: "Ferretería", score: 64, status: "contacted", when: "ayer" },
  { id: "3", name: "Estudio Contable Ruiz", city: "Córdoba", category: "Contador", score: 41, status: "replied", when: "hace 3 días" },
  { id: "4", name: "Gomería El Rulo", city: "Mar del Plata", category: "Gomería", score: 18, status: "new", when: "hace 5 días" },
  { id: "5", name: "Pilates Núcleo", city: "La Plata", category: "Gimnasio", score: 95, status: "won", when: "13 nov" },
];

const COLUMNS: Column<Row>[] = [
  { key: "name", header: "Negocio", cell: (r) => <span className="name-display text-base">{r.name}</span>, sort: { href: "?sort=name", dir: null } },
  { key: "city", header: "Ciudad", cell: (r) => <span className="text-ink-2">{r.city}</span> },
  { key: "category", header: "Rubro", cell: (r) => r.category },
  { key: "score", header: "Score", cell: (r) => <ScoreRamp score={r.score} />, sort: { href: "?sort=score", dir: "desc" } },
  { key: "status", header: "Estado", cell: (r) => <StatusBadge kind="lead" status={r.status} /> },
  { key: "when", header: "Último cambio", cell: (r) => <span className="text-ink-2">{r.when}</span>, align: "right" },
];

const FUNNEL = summarize({
  key: "all",
  label: "Todo",
  found: 412,
  contactable: 288,
  approved: 140,
  sent: 131,
  demo_opened: 58,
  replied: 19,
  meeting: 6,
  won: 2,
});

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid min-w-0 grid-cols-1 content-start gap-3">
      <h2 className="text-[15px] font-bold">{title}</h2>
      {children}
    </section>
  );
}

export default function ComponentesPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const demoAction = demoNextAction({ status: "pending_approval", hasDesign: true, reviewed: true });
  const leadAction = leadNextAction({
    status: "replied",
    name: "Estudio Contable Ruiz",
    hasContact: true,
    demos: [{ status: "published", hasDesign: true, reviewed: true, channels: [{ status: "sent" }] }],
    lastMessage: "inbound",
    projects: [],
  });
  const passive = demoNextAction({ status: "published", hasDesign: true, reviewed: true, channels: [{ status: "sent" }] });

  return (
    <div className={`${panelFont.variable} trm min-h-screen`}>
      <Topbar counts={{ approvals: 12, conversations: 3 }} email="administracion.trm.estudio@ejemplo.com.ar" logout={logout} />
      <main className="mx-auto grid max-w-[1520px] grid-cols-1 gap-10 px-8 pt-6 pb-10 max-md:px-4 max-md:pt-4">
        <PageHeader
          title="Base del sistema"
          subtitle="Muestrario de componentes del panel. Datos de ejemplo."
          back={{ href: "/", label: "Inicio" }}
        >
          <span className="text-[13px] text-ink-2">Etapa 3 · Vidriera de barrio</span>
        </PageHeader>

        <Section title="Botones">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="firma">
              <Check aria-hidden />
              Firmar la demo
            </Button>
            <Button>Guardar</Button>
            <Button variant="outline">
              <Copy aria-hidden />
              Copiar resumen
            </Button>
            <Button variant="secondary">Secundario</Button>
            <Button variant="ghost">Cancelar</Button>
            <Button variant="destructive">Dar de baja</Button>
            <Button variant="link">Ver prospecto</Button>
            <Button disabled>Deshabilitado</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline">Chico</Button>
            <Button size="lg" variant="firma">Grande</Button>
            <Button size="icon" variant="outline" aria-label="Enviar">
              <Send aria-hidden />
            </Button>
            <Button size="icon-sm" variant="ghost" aria-label="Copiar">
              <Copy aria-hidden />
            </Button>
          </div>
        </Section>

        <Section title="Estados">
          <div className="flex flex-wrap gap-2">
            {TONES.map((t) => (
              <ToneTag key={t} tone={t}>
                {t}
              </ToneTag>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {LEAD_STATUSES.map((s) => (
              <StatusBadge key={s} kind="lead" status={s} />
            ))}
            <StatusBadge kind="demo" status="pending_approval" />
            <StatusBadge kind="message" status="received" />
            <StatusBadge kind="project" status="in_progress" />
          </div>
        </Section>

        <Section title="Próxima acción">
          <div className="grid grid-cols-3 items-start gap-6 max-lg:grid-cols-1">
            <NextAction
              title={demoAction.title}
              detail={demoAction.detail}
              emphasis={demoAction.emphasis}
              facts={[
                ["Negocio", "Panadería La Espiga"],
                ["Contenido", "Revisado hoy 10:42"],
              ]}
            >
              <Button variant={buttonVariantFor(demoAction.emphasis)}>Aprobar</Button>
              <Button variant="ghost">Rechazar y volver a borrador</Button>
            </NextAction>
            <NextAction title={leadAction.title} detail={leadAction.detail} emphasis={leadAction.emphasis}>
              <Button variant={buttonVariantFor(leadAction.emphasis)}>Registrar respuesta</Button>
            </NextAction>
            <NextAction title={passive.title} detail={passive.detail} emphasis={passive.emphasis} />
          </div>
        </Section>

        <Section title="Vidriera">
          <div className="grid grid-cols-[repeat(4,84px)_minmax(0,420px)] items-start gap-4 max-md:grid-cols-[repeat(4,64px)]">
            <Vidriera state="vacia" />
            <Vidriera state="borrador">
              <div className="h-full bg-[#f4e3c8] p-1">
                <div className="h-1/3 bg-[#7a3b1d]" />
              </div>
            </Vidriera>
            <Vidriera state="publicada">
              <div className="h-full bg-[#dfe9f2] p-1">
                <div className="h-1/2 bg-[#203d5c]" />
              </div>
            </Vidriera>
            <Vidriera state="cerrada" />
            <Vidriera state="publicada" size="grande" name="Panadería La Espiga" className="max-md:col-span-4">
              <div className="grid h-full grid-rows-[1fr_auto] bg-[#f4e3c8]">
                <div className="grid place-items-center bg-[#7a3b1d] font-serif text-3xl text-[#f4e3c8]">La Espiga</div>
                <div className="p-3 text-xs text-[#5a2c14]">Pan de masa madre todos los días · Rosario</div>
              </div>
            </Vidriera>
          </div>
        </Section>

        <Section title="Filtros, pestañas y pasos">
          <FilterBar
            label="Filtrar por estado"
            current="all"
            options={[
              { key: "all", label: "Todos", href: "?", count: 412 },
              { key: "new", label: "Nuevos", href: "?status=new", count: 188, tone: "nuevo" },
              { key: "demo_ready", label: "Demo lista", href: "?status=demo_ready", count: 31, tone: "listo" },
              { key: "contacted", label: "Contactados", href: "?status=contacted", count: 131, tone: "enviado" },
              { key: "replied", label: "Respondieron", href: "?status=replied", count: 19, tone: "resp" },
            ]}
          >
            <input type="search" placeholder="Buscar negocio…" aria-label="Buscar negocio" className="field w-64 max-md:w-full" />
          </FilterBar>
          <Tabs
            label="Secciones del prospecto"
            current="resumen"
            items={[
              { key: "resumen", label: "Resumen", href: "?tab=resumen" },
              { key: "conversacion", label: "Conversación", href: "?tab=conversacion", count: 4 },
              { key: "propuesta", label: "Propuesta", href: "?tab=propuesta", count: "sin cargar" },
            ]}
          />
          <Stepper steps={DEMO_STEPS} current={2} label="Pasos de la demo" />
          <Stepper steps={DEMO_STEPS} current={DEMO_STEPS.length} label="Pasos de la demo terminada" />
        </Section>

        <Section title="Tabla (en celular, lista)">
          <DataTable
            caption="Prospectos de ejemplo"
            columns={COLUMNS}
            rows={ROWS}
            rowKey={(r) => r.id}
            rowHref={(r) => `?lead=${r.id}`}
            rowLabel={(r) => `Abrir ${r.name}`}
            mobile={(r) => (
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1">
                <span className="name-display text-[17px]">{r.name}</span>
                <ScoreRamp score={r.score} />
                <span className="text-[13px] text-ink-2">
                  {r.category} · {r.city}
                </span>
                <StatusBadge kind="lead" status={r.status} className="justify-self-end" />
              </div>
            )}
          />
          <EmptyState title="No hay prospectos con este filtro" detail="Probá con otro estado o buscá negocios nuevos en el mapa.">
            <Button variant="outline">Buscar en el mapa</Button>
          </EmptyState>
        </Section>

        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6 max-lg:grid-cols-1">
          <Section title="Cifras y pipeline">
            <div className="panel grid gap-5 p-5">
              <StatGroup>
                <Stat label="Para firmar" value={3} detail="1 vence hoy" urgent />
                <Stat label="Envíos hoy" value="12 de 60" />
                <Stat label="Respuestas" value={4} detail="2 sin contestar" />
                <Stat label="Ganados" value={2} detail="este mes" />
              </StatGroup>
              <StackedBar
                label="Prospectos por estado"
                items={[
                  { key: "new", label: "Nuevos", value: 188, tone: "nuevo", href: "?status=new" },
                  { key: "prep", label: "En preparación", value: 42, tone: "prep" },
                  { key: "firma", label: "Para firmar", value: 3, tone: "firma" },
                  { key: "sent", label: "Contactados", value: 131, tone: "enviado" },
                  { key: "resp", label: "Respondieron", value: 19, tone: "resp" },
                  { key: "won", label: "Ganados", value: 2, tone: "ganado" },
                  { key: "closed", label: "Cerrados", value: 27, tone: "cerrado" },
                ]}
              />
            </div>
          </Section>
          <Section title="Embudo">
            <div className="panel p-5">
              <FunnelChart stages={FUNNEL.stages} worst={FUNNEL.worst} />
            </div>
          </Section>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_380px] gap-6 max-lg:grid-cols-1">
          <Section title="Conversación">
            <div className="panel p-5">
              <Thread
                them="Estudio Contable Ruiz"
                messages={[
                  {
                    id: "a",
                    direction: "outbound",
                    channel: "WhatsApp",
                    when: "lun 10:12",
                    body: "Hola, armamos una página de ejemplo para el estudio. Te dejo el link para que la veas.",
                  },
                  {
                    id: "b",
                    direction: "inbound",
                    channel: "WhatsApp",
                    when: "lun 18:40",
                    body: "Hola! Está buena. ¿Cuánto saldría y en cuánto tiempo la tendrían?",
                  },
                ]}
              />
            </div>
          </Section>
          <Section title="Formulario">
            <form className="panel grid gap-4 p-5">
              <FormField id="m-name" label="Nombre del negocio">
                <input className="field" defaultValue="Gomería El Rulo" />
              </FormField>
              <FormField id="m-phone" label="Teléfono" hint="Con código de área, sin 0 ni 15." optional>
                <input className="field" inputMode="tel" />
              </FormField>
              <FormField id="m-mail" label="Email" error="El mail no tiene un formato válido.">
                <input className="field" defaultValue="gomeria@" />
              </FormField>
              <FormField id="m-status" label="Estado">
                <select className="field" defaultValue="new">
                  {LEAD_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </FormField>
              <div className="flex gap-2">
                <Button type="button">Guardar</Button>
                <Button type="button" variant="ghost">
                  Cancelar
                </Button>
              </div>
            </form>
          </Section>
        </div>
      </main>
    </div>
  );
}
