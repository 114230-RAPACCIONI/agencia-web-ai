"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { LogOut, Menu, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV, countLabel, isActive, type NavCountKey } from "@/lib/ui/nav";
import { Brand } from "./brand";

type Counts = Partial<Record<NavCountKey, number>>;

function Count({ k, n, inverse }: { k: NavCountKey; n: number | undefined; inverse?: boolean }) {
  if (!n) return null;
  return (
    <span
      className={cn(
        "inline-grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs font-semibold tabular-nums",
        inverse ? "bg-toldo text-white" : "bg-white text-toldo",
      )}
    >
      <span aria-hidden>{n}</span>
      <span className="sr-only">{`, ${countLabel(k, n)}`}</span>
    </span>
  );
}

function SearchForm({ id, className, autoFocus }: { id: string; className?: string; autoFocus?: boolean }) {
  return (
    <form action="/leads" role="search" aria-label="Buscar prospecto" className={cn("relative", className)}>
      <label htmlFor={id} className="sr-only">
        Buscar prospecto
      </label>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/75" aria-hidden />
      <input
        id={id}
        name="q"
        type="search"
        placeholder="Buscar prospecto…"
        autoFocus={autoFocus}
        className="h-[34px] w-full rounded-control border border-toldo-line bg-toldo-deep pr-3 pl-9 text-[13px] text-white placeholder:text-white/72 focus-visible:border-action focus-visible:outline-none max-xl:h-11 max-xl:text-base"
      />
    </form>
  );
}

/**
 * Toldo: la barra de la marca, la navegación con contadores y el buscador.
 * Desde 1280 px entra todo en una línea; debajo, la navegación va en un menú desplegable
 * y el buscador sigue a la vista hasta 768 px.
 */
export function Topbar({
  counts,
  email,
  logout,
}: {
  counts: Counts;
  email: string;
  logout: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const searchId = useId();
  const menuSearchId = useId();
  const button = useRef<HTMLButtonElement>(null);

  // Al navegar desde el menú, se cierra.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-20 bg-toldo text-white [&_:focus-visible]:outline-action">
      <div className="mx-auto flex h-14 max-w-[1520px] items-center gap-7 px-6 max-[1439px]:gap-5 max-xl:gap-3 max-md:pr-3 max-md:pl-4">
        <Link href="/" className="flex h-11 shrink-0 items-center" aria-label="TRM Estudio, ir a Hoy">
          <Brand />
        </Link>

        <nav aria-label="Principal" className="flex h-full shrink-0 items-stretch gap-0.5 max-xl:hidden">
          {NAV.map((item) => {
            const active = item.href ? isActive(pathname, item.href) : false;
            const n = item.count ? counts[item.count] : undefined;
            const cls = cn(
              "relative flex items-center gap-[7px] px-[11px] text-sm max-[1439px]:px-[9px] whitespace-nowrap transition-[background-color,color] duration-150 focus-visible:-outline-offset-2",
              active
                ? "font-[650] text-white after:absolute after:inset-x-[11px] after:bottom-0 max-[1439px]:after:inset-x-[9px] after:h-[3px] after:rounded-t-[2px] after:bg-white"
                : "font-medium text-white/80",
              item.href ? "hover:bg-toldo-hover hover:text-white" : "cursor-not-allowed text-white/55",
            );
            return item.href ? (
              <Link key={item.label} href={item.href} aria-current={active ? "page" : undefined} className={cls}>
                {item.label}
                {item.count && <Count k={item.count} n={n} />}
              </Link>
            ) : (
              <span key={item.label} aria-disabled="true" title="Pronto" className={cls}>
                {item.label}
                {item.count && <Count k={item.count} n={n} />}
              </span>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 md:min-w-0 md:flex-[0_1_400px] xl:flex-[0_1_260px]">
          <SearchForm id={searchId} className="min-w-0 flex-1 max-md:hidden" />
          <form action={logout} className="max-xl:hidden">
            <button
              type="submit"
              title={`Salir (${email})`}
              className="grid size-[34px] place-items-center rounded-control text-white/80 transition-[background-color,color] duration-150 hover:bg-toldo-hover hover:text-white"
            >
              <LogOut className="size-4" aria-hidden />
              <span className="sr-only">{`Salir (${email})`}</span>
            </button>
          </form>
          <button
            ref={button}
            type="button"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((o) => !o)}
            className="inline-flex h-11 items-center gap-2 rounded-control border border-toldo-line px-3 font-semibold xl:hidden"
          >
            {open ? <X className="size-4" aria-hidden /> : <Menu className="size-4" aria-hidden />}
            Menú
            {!open && (counts.approvals || counts.conversations) ? (
              <span aria-hidden className="size-2 rounded-full bg-action" />
            ) : null}
          </button>
        </div>
      </div>

      {open && (
        <div id={menuId} className="border-t border-toldo-line bg-toldo xl:hidden">
          <div className="mx-auto grid max-w-[1520px] gap-3 px-4 pt-3 pb-4 md:px-6">
            <nav aria-label="Principal">
              <ul className="grid gap-0.5 md:grid-cols-3">
                {NAV.map((item) => {
                  const active = item.href ? isActive(pathname, item.href) : false;
                  const n = item.count ? counts[item.count] : undefined;
                  const cls = cn(
                    "flex min-h-11 items-center gap-2 rounded-control px-3 text-[15px]",
                    active ? "bg-white font-[650] text-toldo" : "font-medium text-white",
                    item.href ? !active && "hover:bg-toldo-hover" : "text-white/55",
                  );
                  return (
                    <li key={item.label}>
                      {item.href ? (
                        <Link href={item.href} aria-current={active ? "page" : undefined} className={cls}>
                          {item.label}
                          {item.count && <span className="ml-auto md:ml-0"><Count k={item.count} n={n} inverse={active} /></span>}
                        </Link>
                      ) : (
                        <span aria-disabled="true" className={cls}>
                          {item.label}
                          <span className="ml-auto text-xs whitespace-nowrap md:ml-0">Pronto</span>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>
            <div className="grid min-w-0 gap-3 md:border-t md:border-toldo-line md:pt-3">
              <SearchForm id={menuSearchId} className="md:hidden" />
              <form action={logout} className="flex min-w-0 items-center gap-3">
                <span className="min-w-0 flex-1 truncate text-[13px] text-white/80">{email}</span>
                <button
                  type="submit"
                  className="inline-flex h-11 items-center gap-2 rounded-control border border-toldo-line px-3 text-sm font-semibold hover:bg-toldo-hover"
                >
                  <LogOut className="size-4" aria-hidden />
                  Salir
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
