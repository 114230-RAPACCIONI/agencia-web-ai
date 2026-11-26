import { cn } from "@/lib/utils";
import type { ShopState } from "@/lib/ui/today";
import { Vinilo } from "./vinilo";

export type VidrieraState = ShopState;

const VINILO: Record<VidrieraState, string> = {
  vacia: "Sin diseño",
  borrador: "Sin publicar",
  publicada: "Publicada",
  cerrada: "Cerrada",
};

/**
 * Vidrio sin captura, dibujado según el estado y sin texto en la chica (la fila ya lo dice):
 * vacío con un reflejo, tapado con papel mientras se prepara, iluminado con la franja amarilla si ya está publicada.
 */
function Pane({ state, label, big, short }: { state: VidrieraState; label?: string; big: boolean; short: boolean }) {
  const papel = state === "borrador";
  return (
    <div
      className={cn(
        "relative grid place-items-center overflow-hidden",
        short ? "aspect-[2/1]" : "aspect-[16/10]",
        papel ? "bg-[#e9dfc6]" : state === "publicada" ? "bg-white" : "bg-[#e6ebe5]",
        "shadow-[inset_0_0_0_1px_#cfd6ce]",
      )}
    >
      {papel ? (
        <>
          <span aria-hidden className="absolute top-[6%] left-[8%] h-[9%] w-[18%] -rotate-12 bg-white/70" />
          <span aria-hidden className="absolute top-[6%] right-[8%] h-[9%] w-[18%] rotate-12 bg-white/70" />
        </>
      ) : (
        <>
          <span aria-hidden className="absolute -top-1/4 left-[36%] h-[150%] w-[7%] rotate-[28deg] bg-white/75" />
          <span aria-hidden className="absolute -top-1/4 left-[47%] h-[150%] w-[3%] rotate-[28deg] bg-white/50" />
        </>
      )}
      {state === "publicada" && <span aria-hidden className="absolute inset-x-0 bottom-0 h-[7%] bg-action" />}
      {big && label && <span className="relative px-6 text-center text-sm font-semibold text-ink-2">{label}</span>}
    </div>
  );
}

/**
 * La demo de cada negocio en un marco de aluminio. Chica en las filas; grande con marquesina
 * (nombre del negocio) y vinilo de estado en los detalles. Revocada o vencida: persiana baja.
 * Sin estado (`null`) el negocio todavía no tiene vidriera: queda el hueco punteado.
 */
export function Vidriera({
  state,
  src,
  alt = "",
  name,
  size = "chica",
  vinilo,
  empty,
  children,
  tall = false,
  short = false,
  className,
}: {
  state: VidrieraState | null;
  /** Captura de la demo. Sin captura y sin children se dibuja el vidrio del estado. */
  src?: string | null;
  alt?: string;
  /** Marquesina de la vidriera grande. */
  name?: string;
  size?: "chica" | "grande";
  /** Texto del vinilo (por defecto según el estado). */
  vinilo?: string;
  /** Texto sobre el vidrio vacío de la grande (en la chica no se muestra). */
  empty?: string;
  /** Vista previa viva en lugar de la captura (por ejemplo, la demo escalada). */
  children?: React.ReactNode;
  /**
   * Grande y alta: el vidrio llena el alto que le dé `className` (la vista previa entera, con su scroll).
   * Debajo de lg el vidrio pierde el marco de los costados para que la demo tenga el ancho de la pantalla.
   */
  tall?: boolean;
  /** Grande y baja (2:1): en el atril, para que el botón de la decisión quede arriba del pliegue. */
  short?: boolean;
  className?: string;
}) {
  if (state === null)
    return (
      <span aria-hidden className={cn("block flex-none rounded-[4px] border border-dashed border-line-strong p-[3px] pt-[7px]", className)}>
        <span className="block aspect-[16/10]" />
      </span>
    );

  const big = size === "grande";
  const label = empty ?? (state === "vacia" ? "Todavía sin diseño" : "Sin captura guardada");
  const vidrio = children ? (
    <div className={cn("relative overflow-hidden bg-white", tall ? "h-full" : short ? "aspect-[2/1]" : "aspect-[16/10]")}>{children}</div>
  ) : tall ? (
    <div className="grid h-full place-items-center bg-[#e6ebe5] p-6 text-center text-sm font-semibold text-ink-2 shadow-[inset_0_0_0_1px_#cfd6ce]">{label}</div>
  ) : src ? (
    // eslint-disable-next-line @next/next/no-img-element -- miniatura ya optimizada, tamaño fijo y lazy
    <img src={src} alt={alt} loading="lazy" className="block aspect-[16/10] w-full object-cover object-top-left" />
  ) : (
    <Pane state={state} label={label} big={big} short={short} />
  );
  const persiana = state === "cerrada" && <span aria-hidden className="persiana absolute inset-[7px_3px_3px] opacity-92" />;

  if (!big)
    return (
      <span className={cn("relative block flex-none overflow-hidden rounded-[4px] bg-aluminio p-[3px] pt-[7px]", className)}>
        <span className="block overflow-hidden rounded-[1px]">{vidrio}</span>
        {persiana}
      </span>
    );

  return (
    <figure className={cn("relative m-0 overflow-hidden rounded-frame bg-aluminio", tall && "flex flex-col", className)}>
      <figcaption className="flex h-[34px] items-center gap-2.5 px-3.5 text-white">
        <span className="brand-display min-w-0 truncate text-base tracking-[0.06em]">{name}</span>
        <Vinilo state={state} className="ml-auto">
          {vinilo ?? VINILO[state]}
        </Vinilo>
      </figcaption>
      <div className={cn("relative mx-1.5 mb-1.5 overflow-hidden rounded-[3px]", tall && "min-h-0 flex-1 max-lg:mx-0 max-lg:mb-0 max-lg:rounded-none")}>
        {vidrio}
        {/* Alta, la persiana queda a medio bajar: la demo cerrada se sigue pudiendo revisar. */}
        {state === "cerrada" && <span aria-hidden className={cn("persiana pointer-events-none absolute inset-x-0 top-0 opacity-92", tall ? "h-[28%]" : "bottom-0")} />}
      </div>
    </figure>
  );
}
