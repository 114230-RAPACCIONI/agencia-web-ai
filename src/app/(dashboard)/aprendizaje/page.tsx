import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ActionSwitch } from "@/components/dashboard/action-switch";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { Stat, StatGroup } from "@/components/dashboard/stat";
import { Tabs } from "@/components/dashboard/tabs";
import { WeekBars } from "@/components/dashboard/week-bars";
import { changedFields, copyFields, weeklyRates } from "@/lib/ai/corrections";
import { requireAdmin } from "@/lib/auth";
import { LEARNING_TABS, MAX_ACTIVE_LESSONS, learningTabHref, parseLearningTab, weekBars, wordDiff, type DiffPart } from "@/lib/ui/learning";
import { dayMonth } from "@/lib/ui/today";
import { cn } from "@/lib/utils";
import { createLesson, setLessonActive } from "./actions";
import { LessonForm } from "./lesson-form";

const requestTime = () => Date.now();

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const alert = "rounded-control border border-danger-line bg-danger-bg px-4 py-3 text-sm font-semibold text-danger";

function Diff({ parts, kind }: { parts: readonly DiffPart[]; kind: "del" | "ins" }) {
  if (!parts.length) return <span className="text-ink-3">(vacío)</span>;
  return (
    <>
      {parts.map((p, i) =>
        !p.changed ? (
          <span key={i}>{p.text}</span>
        ) : kind === "del" ? (
          <del key={i} className="rounded-[2px] bg-danger-bg text-danger decoration-danger/70">
            {p.text}
          </del>
        ) : (
          <ins key={i} className="rounded-[2px] bg-[#dcf0e3] font-semibold text-[#135f39] no-underline">
            {p.text}
          </ins>
        ),
      )}
    </>
  );
}

/** Correcciones a la vista de entrada: la pantalla no se vuelve una lista interminable. */
const FIRST = 8;

export default async function LearningPage({ searchParams }: { searchParams: Promise<{ tab?: string; todas?: string }> }) {
  const sp = await searchParams;
  const asked = parseLearningTab(sp.tab);
  const showAll = sp.todas === "1";
  const { supabase } = await requireAdmin();
  const now = requestTime();
  const [corrections, lessons, recent] = await Promise.all([
    supabase
      .from("ai_corrections")
      .select("id,category,original,final,reason,created_at")
      .eq("edited", true)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("ai_lessons")
      .select("id,category,rule,bad_example,good_example,active,source_correction_id")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false }),
    supabase.from("ai_corrections").select("created_at,edited").order("created_at", { ascending: false }).limit(200),
  ]);

  // Orden fijo (la más nueva arriba): si se reordenara al apagar una, la fila saltaría bajo el cursor.
  const rules = lessons.data ?? [];
  const active = rules.filter((l) => l.active).length;
  const used = new Set(rules.map((l) => l.source_correction_id));
  const pending = (corrections.data ?? []).filter((c) => !used.has(c.id));
  const visible = showAll ? pending : pending.slice(0, FIRST);
  const tab = asked ?? (pending.length ? "correcciones" : "reglas");
  const bars = weekBars(weeklyRates(recent.data ?? []), now);
  const reviewed = bars.reduce((s, b) => s + b.total, 0);
  const untouched = bars.reduce((s, b) => s + b.untouched, 0);
  const full = active >= MAX_ACTIVE_LESSONS;

  return (
    <>
      <PageHeader
        title="Aprendizaje de la IA"
        subtitle={<p>Lo que corregís antes de aprobar queda acá. Las reglas encendidas se suman cada vez que la IA escribe una demo.</p>}
      />

      <section aria-label="Resumen" className="panel mb-5 grid gap-x-8 gap-y-5 px-5 pt-4 pb-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <StatGroup className="content-start sm:grid-cols-2">
          <Stat
            label="Aprobados sin editar"
            value={reviewed ? `${Math.round((untouched / reviewed) * 100)} %` : "—"}
            detail={reviewed ? `${untouched} de ${reviewed} en 8 semanas` : "Todavía no hay textos revisados"}
          />
          <Stat
            label="Reglas encendidas"
            value={`${active} de ${MAX_ACTIVE_LESSONS}`}
            urgent={full}
            detail={full ? "Llegaste al tope" : !rules.length ? "Ninguna todavía" : rules.length - active === 1 ? "1 apagada" : `${rules.length - active} apagadas`}
          />
        </StatGroup>
        {recent.error ? (
          <p className="self-center text-sm text-ink-2">No se pudo leer la tasa semanal.</p>
        ) : (
          <div className="grid gap-2">
            <h2 className="text-[13px] text-ink-2">Sin editar, por semana</h2>
            <WeekBars bars={bars} />
          </div>
        )}
      </section>

      <Tabs
        label="Secciones"
        current={tab}
        items={LEARNING_TABS.map((t) => ({
          key: t.key,
          label: t.label,
          href: learningTabHref(t.key),
          count: t.key === "correcciones" ? (corrections.error ? undefined : pending.length) : lessons.error ? undefined : `${active} encendidas`,
        }))}
      />

      {full && (
        <p role="status" className="mb-4 rounded-control border border-line-strong bg-sunk px-4 py-3 text-sm">
          <b className="font-semibold text-urgent">Hay {MAX_ACTIVE_LESSONS} reglas encendidas, el máximo.</b> Para sumar otra, apagá alguna en{" "}
          {tab === "reglas" ? "la lista de abajo" : <Link href={learningTabHref("reglas")} className="font-semibold text-toldo underline underline-offset-3">Reglas</Link>}.
        </p>
      )}

      {tab === "correcciones" ? (
        corrections.error ? (
          <p role="alert" className={alert}>
            No se pudieron leer las correcciones. Recargá la página.
          </p>
        ) : (
          <>
            {lessons.error && (
              <p role="alert" className={cn(alert, "mb-4")}>
                No se pudieron leer las reglas: puede que alguna de estas correcciones ya tenga la suya.
              </p>
            )}
            {!pending.length ? (
              <EmptyState
                title="No hay correcciones sin revisar"
                detail="Cuando cambies un texto de la IA antes de aprobar una demo, va a aparecer acá con el antes y el después."
              />
            ) : (
              <ul className="m-0 grid list-none gap-4 p-0">
                {visible.map((c) => {
                  const changes = changedFields(copyFields(c.original), copyFields(c.final));
                  const first = changes[0];
                  return (
                    <li key={c.id}>
                      <article aria-labelledby={`corr-${c.id}`} className="panel grid gap-4 px-5 pt-4 pb-5">
                        <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <h3 id={`corr-${c.id}`} className="text-[15px] font-bold first-letter:uppercase">
                            {c.category ?? "Sin rubro"}
                          </h3>
                          <time dateTime={c.created_at} className="text-[13px] text-ink-2 tabular-nums">
                            {dayMonth(c.created_at)}
                          </time>
                          {c.reason && <p className="basis-full text-sm">Por qué: {c.reason}</p>}
                        </header>
                        {!changes.length ? (
                          <p className="text-sm text-ink-2">El cambio fue en datos que no se usan para aprender (teléfono, dirección o nombre).</p>
                        ) : (
                          <div className="overflow-hidden rounded-control border border-line">
                            <div aria-hidden className="grid grid-cols-[120px_minmax(0,1fr)_minmax(0,1fr)] bg-sunk text-xs font-semibold text-ink-2 max-md:hidden">
                              <span className="px-3 py-2">Campo</span>
                              <span className="border-l border-line px-3 py-2">Lo que escribió la IA</span>
                              <span className="border-l border-line px-3 py-2">Cómo quedó</span>
                            </div>
                            <dl className="m-0 divide-y divide-line">
                              {changes.map((ch) => {
                                const d = wordDiff(ch.before, ch.after);
                                return (
                                  <div key={ch.label} className="grid text-sm md:grid-cols-[120px_minmax(0,1fr)_minmax(0,1fr)]">
                                    <dt className="px-3 pt-2.5 text-[13px] font-semibold md:py-2.5">{ch.label}</dt>
                                    <dd className="m-0 px-3 py-1.5 whitespace-pre-line text-ink-2 md:border-l md:border-line md:py-2.5">
                                      <span className="text-xs font-semibold text-ink-2 md:sr-only">Antes: </span>
                                      <Diff parts={d.before} kind="del" />
                                    </dd>
                                    <dd className="m-0 px-3 pt-1.5 pb-2.5 whitespace-pre-line md:border-l md:border-line md:py-2.5">
                                      <span className="text-xs font-semibold text-ink-2 md:sr-only">Después: </span>
                                      <Diff parts={d.after} kind="ins" />
                                    </dd>
                                  </div>
                                );
                              })}
                            </dl>
                          </div>
                        )}
                        <LessonForm
                          idBase={`corr-${c.id}`}
                          action={createLesson.bind(null, c.id)}
                          category={c.category ?? ""}
                          bad={first?.before.slice(0, 300)}
                          good={first?.after.slice(0, 300)}
                          full={full}
                        />
                      </article>
                    </li>
                  );
                })}
              </ul>
            )}
            {visible.length < pending.length && (
              <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-2">
                Se muestran las {visible.length} más nuevas de {pending.length}.
                <Link
                  href={`${learningTabHref("correcciones")}&todas=1`}
                  className="inline-flex min-h-8 items-center font-semibold text-toldo underline underline-offset-3 max-md:min-h-11"
                >
                  Ver todas
                </Link>
              </p>
            )}
          </>
        )
      ) : lessons.error ? (
        <p role="alert" className={alert}>
          No se pudieron leer las reglas. Recargá la página.
        </p>
      ) : (
        <div className="grid gap-4">
          <details className="panel group/nueva px-5 py-1 open:pb-5">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-semibold [&::-webkit-details-marker]:hidden">
              <ChevronRight aria-hidden className="size-4 text-ink-2 transition-transform duration-150 group-open/nueva:rotate-90 motion-reduce:transition-none" />
              Escribir una regla nueva
            </summary>
            <LessonForm idBase="nueva" action={createLesson.bind(null, null)} category="" full={full} className="mt-2" />
          </details>
          {!rules.length ? (
            <EmptyState
              title="Todavía no hay reglas"
              detail="Convertí una corrección en regla, o escribí una arriba. Una regla corta y concreta: «El botón pide turno, no Contactar»."
            />
          ) : (
            <ul className="panel m-0 list-none divide-y divide-line p-0">
              {rules.map((l) => (
                <li key={l.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 px-4 py-3">
                  <ActionSwitch
                    checked={l.active}
                    action={setLessonActive.bind(null, l.id, !l.active)}
                    labelledBy={`regla-${l.id}`}
                    describedBy={`regla-${l.id}-meta`}
                    className="mt-0.5"
                  />
                  <div className="grid min-w-0 gap-1 pt-2.5">
                    <p id={`regla-${l.id}`} className={cn("text-[15px] leading-snug", l.active ? "font-semibold" : "text-ink-2")}>
                      {l.rule}
                    </p>
                    <p id={`regla-${l.id}-meta`} className="text-[13px] text-ink-2">
                      {l.active ? "Encendida" : "Apagada"} · {l.category ? cap(l.category) : "Todos los rubros"}
                      {l.source_correction_id != null && " · salió de una corrección"}
                    </p>
                    {(l.bad_example || l.good_example) && (
                      <dl className="m-0 mt-1 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1 text-[13px]">
                        {l.bad_example && (
                          <>
                            <dt className="font-semibold text-danger">Mal</dt>
                            <dd className="m-0 wrap-anywhere text-ink-2">{l.bad_example}</dd>
                          </>
                        )}
                        {l.good_example && (
                          <>
                            <dt className="font-semibold text-[#135f39]">Bien</dt>
                            <dd className="m-0 wrap-anywhere">{l.good_example}</dd>
                          </>
                        )}
                      </dl>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
}
