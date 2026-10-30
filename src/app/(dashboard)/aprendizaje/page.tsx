import { Button } from "@/components/ui/button";
import { changedFields, copyFields, weeklyRates } from "@/lib/ai/corrections";
import { requireAdmin } from "@/lib/auth";
import { createLesson, setLessonActive } from "./actions";
import { LessonForm } from "./lesson-form";

export default async function LearningPage() {
  const { supabase } = await requireAdmin();
  const [{ data: corrections }, { data: lessons }, { data: recent }] = await Promise.all([
    supabase
      .from("ai_corrections")
      .select("id,category,original,final,reason,created_at")
      .eq("edited", true)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("ai_lessons")
      .select("id,category,rule,bad_example,good_example,active,source_correction_id")
      .order("created_at", { ascending: false }),
    supabase
      .from("ai_corrections")
      .select("created_at,edited")
      .order("created_at", { ascending: false })
      .limit(200),
  ]);
  const weeks = weeklyRates(recent ?? []);
  const used = new Set(lessons?.map((l) => l.source_correction_id));
  const pending = corrections?.filter((c) => !used.has(c.id)) ?? [];

  return (
    <div className="max-w-5xl space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">Aprendizaje de la IA</h1>
      <p className="text-sm text-muted-foreground">
        Cada texto que corregís antes de aprobar queda acá. Convertí las correcciones
        útiles en reglas cortas; las activas se usarán en la próxima generación.
      </p>

      <section className="panel space-y-3 p-6">
        <h2 className="text-lg font-semibold">Aprobados sin editar</h2>
        {!weeks.length ? (
          <p className="text-sm text-muted-foreground">Todavía no hay textos revisados.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {weeks.map((w) => (
              <li key={w.week} className="flex justify-between tabular-nums">
                <span>Semana del {new Date(`${w.week}T00:00:00Z`).toLocaleDateString("es-AR", { timeZone: "UTC" })}</span>
                <span>
                  {Math.round((w.untouched / w.total) * 100)}% ({w.untouched} de {w.total})
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel space-y-3 p-6">
        <h2 className="text-lg font-semibold">Reglas ({lessons?.filter((l) => l.active).length ?? 0} activas)</h2>
        {!lessons?.length && <p className="text-sm text-muted-foreground">Todavía no hay reglas.</p>}
        <ul className="space-y-3">
          {lessons?.map((l) => (
            <li key={l.id} className="space-y-1 border-b pb-3 text-sm last:border-0">
              <p className={l.active ? "" : "text-muted-foreground line-through"}>{l.rule}</p>
              <p className="text-xs text-muted-foreground">
                {l.category ?? "Todos los rubros"}
                {l.bad_example && ` · Mal: ${l.bad_example}`}
                {l.good_example && ` · Bien: ${l.good_example}`}
              </p>
              <form action={setLessonActive.bind(null, l.id, !l.active)}>
                <Button type="submit" variant="outline">
                  {l.active ? "Desactivar" : "Activar"}
                </Button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Correcciones sin revisar ({pending.length})</h2>
        {!pending.length && (
          <p className="text-sm text-muted-foreground">No hay correcciones pendientes.</p>
        )}
        {pending.map((c) => {
          const changes = changedFields(copyFields(c.original), copyFields(c.final));
          const first = changes[0];
          return (
            <article key={c.id} className="panel space-y-3 p-6">
              <p className="text-xs text-muted-foreground">
                {c.category ?? "Sin rubro"} · {new Date(c.created_at).toLocaleDateString("es-AR")}
              </p>
              {c.reason && <p className="text-sm">Motivo: {c.reason}</p>}
              {changes.map((ch) => (
                <div key={ch.label} className="space-y-1 text-sm">
                  <p className="text-xs font-medium">{ch.label}</p>
                  <p className="whitespace-pre-line text-muted-foreground line-through">{ch.before}</p>
                  <p className="whitespace-pre-line">{ch.after}</p>
                </div>
              ))}
              <LessonForm
                action={createLesson.bind(null, c.id)}
                category={c.category ?? ""}
                bad={first?.before.slice(0, 300)}
                good={first?.after.slice(0, 300)}
              />
            </article>
          );
        })}
      </section>
    </div>
  );
}
