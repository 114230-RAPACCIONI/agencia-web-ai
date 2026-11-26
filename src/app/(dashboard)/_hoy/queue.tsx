import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import { ToneTag } from "@/components/dashboard/status-badge";
import { Vidriera } from "@/components/dashboard/vidriera";
import { cn } from "@/lib/utils";
import type { QueueGroup, QueueItem } from "@/lib/ui/today";

/** Más de esto por grupo se ve en su pantalla. */
export const GROUP_LIMIT = 6;

const MORE: Record<QueueGroup["id"], { href: string; label: string }> = {
  firma: { href: "/aprobaciones", label: "Ver todas en Aprobaciones" },
  contestar: { href: "/conversaciones?f=pendientes", label: "Ver todas en Conversaciones" },
  mandar: { href: "/aprobaciones", label: "Ver todos en Aprobaciones" },
  preparar: { href: "/demos", label: "Ver todas en Demos" },
};

export type DoneRow = { key: string; name: string; meta: string; what: string; detail: string; at: string; tag: QueueItem["tag"]; mark: string; thumb: string | null; shop: QueueItem["shop"] };

/*
 * Fila de la cola. Celular: vidriera a la izquierda y tres renglones. Desde lg: seis columnas.
 * Entre xl y 1440 el atril ocupa lugar y el plazo baja debajo de la etiqueta.
 */
const ROW =
  "grid grid-cols-[64px_minmax(0,1fr)_auto] gap-x-3 gap-y-1 px-3.5 py-3 [grid-template-areas:'v_quien_quien'_'v_que_plazo'_'v_tag_accion'] " +
  "lg:grid-cols-[84px_minmax(170px,1.3fr)_minmax(150px,1fr)_116px_116px_96px] lg:items-center lg:gap-3.5 lg:px-4 lg:py-2 lg:[grid-template-areas:'v_quien_que_tag_plazo_accion'] " +
  "xl:max-[1439px]:grid-cols-[84px_minmax(150px,1.3fr)_minmax(130px,1fr)_124px_96px] xl:max-[1439px]:[grid-template-areas:'v_quien_que_tag_accion']";

function Cells({ item, done }: { item: Pick<QueueItem, "name" | "meta" | "what" | "detail" | "tag" | "thumb" | "shop"> & { plazo: React.ReactNode; accion: React.ReactNode }; done?: boolean }) {
  // Lo resuelto se apaga sin bajar la opacidad: el texto tiene que seguir con contraste AA.
  const dim = done && "grayscale";
  return (
    <>
      <Vidriera
        state={item.shop}
        src={item.thumb}
        className={cn("w-16 self-start [grid-area:v] lg:w-[84px] lg:self-center", dim)}
      />
      <span className={cn("min-w-0 [grid-area:quien]", done && "text-ink-2")}>
        <span className="name-display block text-[17px] max-lg:leading-[1.3] max-lg:whitespace-normal lg:truncate">{item.name}</span>
        <small className="block truncate text-[13px] text-ink-2 max-lg:hidden">{item.meta}</small>
      </span>
      <span className={cn("min-w-0 text-sm [grid-area:que]", done && "text-ink-2")}>
        <span className="block truncate">{item.what}</span>
        <small className="block truncate text-[13px] text-ink-2 max-lg:hidden">{item.detail}</small>
      </span>
      <span className="grid justify-items-start gap-1 self-center [grid-area:tag]">
        <ToneTag tone={item.tag.tone}>{item.tag.text}</ToneTag>
        <span className="hidden text-xs xl:max-[1439px]:block">{item.plazo}</span>
      </span>
      <span className="self-center text-right text-xs whitespace-nowrap [grid-area:plazo] lg:text-[13px] xl:max-[1439px]:hidden">
        {item.plazo}
      </span>
      <span className="self-center justify-self-end [grid-area:accion]">{item.accion}</span>
    </>
  );
}

function Plazo({ when }: { when: QueueItem["when"] }) {
  return <span className={when.urgent ? "font-semibold text-urgent" : "text-ink-2"}>{when.text}</span>;
}

function Row({ item, selected }: { item: QueueItem; selected: boolean }) {
  const desc = `${item.name}, ${item.what}. ${item.when.text}`;
  return (
    <li
      className={cn(
        "relative min-h-16 transition-colors duration-150 hover:bg-sunk",
        selected && "xl:rounded-[6px] xl:bg-[#f4f6f2] xl:shadow-[inset_0_0_0_1.5px_var(--color-ink)]",
      )}
    >
      <div className={ROW}>
        <Cells
          item={{
            ...item,
            plazo: <Plazo when={item.when} />,
            // La fila no firma ni manda: solo elige. El verbo dice qué se decide y el botón de verdad está en el atril.
            accion: (
              <span aria-hidden className="inline-flex items-center gap-0.5 text-[13px] font-semibold whitespace-nowrap max-lg:min-h-11">
                {item.verb}
                <ChevronRight className="size-4 text-ink-2" />
              </span>
            ),
          }}
        />
      </div>
      {/* Con atril (xl) la fila elige; sin atril lleva a la pantalla donde se resuelve. */}
      <Link
        href={{ query: { sel: item.key } }}
        replace
        scroll={false}
        data-sel={item.key}
        aria-label={`Ver la decisión: ${desc}`}
        aria-current={selected ? "true" : undefined}
        className="absolute inset-0 rounded-[6px] focus-visible:outline-offset-[-2px] max-xl:hidden"
      />
      <Link href={item.href} aria-label={`${desc}. Abre la pantalla para ${item.verb.toLowerCase()}`} className="absolute inset-0 rounded-[6px] focus-visible:outline-offset-[-2px] xl:hidden" />
    </li>
  );
}
function GroupTitle({ title, n, hint }: { title: string; n: number; hint?: string }) {
  return (
    <h2 className="flex items-center gap-2.5 px-4 pt-3.5 pb-2 text-[15px] font-bold">
      {title} <span className="font-medium text-ink-2">{n}</span>
      {hint && <span className="ml-auto text-[13px] font-normal text-ink-2 max-md:hidden">{hint}</span>}
    </h2>
  );
}

function Group({ g, selected, paused }: { g: QueueGroup; selected: string | null; paused: boolean }) {
  const hint = g.id === "mandar" && paused ? "Envíos pausados: se puede publicar, no mandar" : g.hint;
  return (
    <div className="border-line not-first:border-t">
      <GroupTitle title={g.title} n={g.total} hint={hint} />
      <ul className="m-0 grid list-none gap-0 px-0 pb-2 lg:px-0">
        {g.items.map((i) => (
          <Row key={i.key} item={i} selected={i.key === selected} />
        ))}
      </ul>
      {g.total > g.items.length && (
        <p className="px-4 pb-3">
          <Link href={MORE[g.id].href} className="inline-flex min-h-8 items-center text-[13px] font-semibold text-toldo underline underline-offset-3 max-md:min-h-11">
            {MORE[g.id].label} ({g.total})
          </Link>
        </p>
      )}
    </div>
  );
}

function Done({ done }: { done: readonly DoneRow[] }) {
  return (
    <div className="border-line not-first:border-t">
      <GroupTitle title="Resuelto hoy" n={done.length} />
      <ul className="m-0 grid list-none px-0 pb-2">
        {done.map((d) => (
          <li key={d.key} className="min-h-16">
            <div className={ROW}>
              <Cells
                done
                item={{
                  ...d,
                  plazo: <span className="text-ink-2">{d.at}</span>,
                  accion: (
                    <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-2">
                      <Check className="size-4" aria-hidden />
                      {d.mark}
                    </span>
                  ),
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

const Key = ({ children }: { children: React.ReactNode }) => (
  <kbd className="rounded-[3px] border border-line-strong bg-sunk px-1.5 py-px font-sans text-xs font-semibold text-ink">{children}</kbd>
);

/** Lo resuelto va antes de "Para preparar": preparar no es una decisión del día y el cierre tiene que verse. */
export function Queue({ groups, selected, done, paused }: { groups: readonly QueueGroup[]; selected: string | null; done: readonly DoneRow[]; paused: boolean }) {
  const decide = groups.filter((g) => g.id !== "preparar");
  const prep = groups.find((g) => g.id === "preparar");
  return (
    <section aria-label="Cola de decisiones" className="panel overflow-hidden">
      {decide.map((g) => (
        <Group key={g.id} g={g} selected={selected} paused={paused} />
      ))}
      {done.length > 0 && <Done done={done} />}
      {prep && <Group g={prep} selected={selected} paused={paused} />}
      <p className="border-t border-line px-4 py-2.5 text-[13px] text-ink-2 max-xl:hidden">
        <Key>j</Key> y <Key>k</Key> para moverte por la cola · <Key>Enter</Key> para ir a la decisión
      </p>
    </section>
  );
}
