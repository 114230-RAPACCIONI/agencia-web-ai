import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type Column<T> = {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  className?: string;
  align?: "left" | "right";
  /** Orden por columna con un link (el orden lo hace el servidor). */
  sort?: { href: string; dir: "asc" | "desc" | null };
};

/**
 * Tabla densa con encabezado fijo. Con `rowHref` la fila entera es clickeable: el link va en la
 * primera celda y se estira sobre la fila, así el lector de pantalla oye un solo link por fila.
 * En celular se muestra `mobile(row)` como lista; sin `mobile`, la tabla se desplaza de costado.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  rowHref,
  rowLabel,
  rowCurrent,
  mobile,
  caption,
  empty,
  maxHeight,
  className,
}: {
  columns: readonly Column<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  rowHref?: (row: T) => string;
  /** Texto del link de la fila (por defecto, el contenido de la primera celda). */
  rowLabel?: (row: T) => string;
  /** La fila elegida (la que se ve en detalle): se marca y su link lleva `aria-current`. */
  rowCurrent?: (row: T) => boolean;
  mobile?: (row: T) => React.ReactNode;
  caption?: string;
  empty?: React.ReactNode;
  /**
   * Alto máximo con scroll interno (el encabezado queda fijo adentro). Sin él scrollea la página y, desde lg,
   * el encabezado queda fijo debajo del toldo: un solo scroll, no una caja dentro de otra.
   */
  maxHeight?: string;
  className?: string;
}) {
  if (rows.length === 0 && empty) return <>{empty}</>;
  return (
    // overflow-clip recorta las esquinas sin volverse contenedor de scroll: así el encabezado puede pegarse a la página.
    <div className={cn("rounded-frame border border-line bg-surface", maxHeight ? "overflow-hidden" : "overflow-clip", className)}>
      <div
        className={cn("relative", maxHeight ? "overflow-auto" : "max-lg:overflow-x-auto", mobile && "max-md:hidden")}
        style={maxHeight ? { maxHeight } : undefined}
      >
        <table className="data-table" data-sticky={maxHeight ? undefined : "page"}>
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={cn(c.align === "right" && "text-right", c.className)}
                  aria-sort={c.sort?.dir ? (c.sort.dir === "asc" ? "ascending" : "descending") : undefined}
                >
                  {c.sort ? (
                    <Link
                      href={c.sort.href}
                      className={cn(
                        "inline-flex h-full items-center gap-1 hover:text-ink",
                        c.align === "right" && "flex-row-reverse",
                        c.sort.dir && "text-ink",
                      )}
                    >
                      {c.header}
                      {c.sort.dir === "asc" ? (
                        <ArrowUp className="size-3.5" aria-hidden />
                      ) : c.sort.dir === "desc" ? (
                        <ArrowDown className="size-3.5" aria-hidden />
                      ) : (
                        <ArrowUpDown className="size-3.5 opacity-50" aria-hidden />
                      )}
                    </Link>
                  ) : (
                    c.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const href = rowHref?.(row);
              const isCurrent = rowCurrent?.(row) ?? false;
              return (
                <tr
                  key={rowKey(row)}
                  className={cn(href && "relative cursor-pointer", isCurrent && "bg-[#f4f6f2] shadow-[inset_3px_0_0_var(--color-ink)]")}
                >
                  {columns.map((c, i) => (
                    <td key={c.key} className={cn(c.align === "right" && "text-right", c.className)}>
                      {href && i === 0 ? (
                        <Link
                          href={href}
                          aria-label={rowLabel?.(row)}
                          aria-current={isCurrent ? "true" : undefined}
                          className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ink"
                        >
                          {c.cell(row)}
                        </Link>
                      ) : (
                        c.cell(row)
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {mobile && (
        <ul className="divide-y divide-line md:hidden">
          {rows.map((row) => {
            const href = rowHref?.(row);
            const isCurrent = rowCurrent?.(row) ?? false;
            return (
              <li key={rowKey(row)} className={cn(isCurrent && "bg-[#f4f6f2] shadow-[inset_3px_0_0_var(--color-ink)]")}>
                {href ? (
                  <Link href={href} aria-current={isCurrent ? "true" : undefined} className="block min-h-11 px-4 py-3 active:bg-sunk">
                    {mobile(row)}
                  </Link>
                ) : (
                  <div className="px-4 py-3">{mobile(row)}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
