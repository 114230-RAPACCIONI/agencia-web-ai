"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CheckCircle2,
  FolderKanban,
  Globe,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  Settings,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const groups = [
  {
    caption: "Panel",
    items: [
      { label: "Inicio", icon: LayoutDashboard, href: "/" },
      { label: "Prospectos", icon: Users, href: "/leads" },
      { label: "Aprobaciones", icon: CheckCircle2, href: "/aprobaciones" },
    ],
  },
  {
    caption: "Agencia",
    items: [
      { label: "Demos", icon: Globe, href: "/demos" },
      { label: "Conversaciones", icon: Inbox },
      { label: "Proyectos", icon: FolderKanban, href: "/proyectos" },
      { label: "Métricas", icon: BarChart3, href: "/metricas" },
      { label: "Aprendizaje IA", icon: GraduationCap, href: "/aprendizaje" },
    ],
  },
  {
    caption: "Sistema",
    items: [{ label: "Ajustes", icon: Settings, href: "/ajustes" }],
  },
];

/** Marca: hexágono cobre con la inicial de la agencia. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-10 items-center justify-center bg-[image:var(--grad-copper)] text-base font-semibold text-white shadow-[0_10px_20px_-10px_rgba(180,90,60,0.8)] [clip-path:polygon(50%_0,93%_25%,93%_75%,50%_100%,7%_75%,7%_25%)]",
        className,
      )}
    >
      A
    </span>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="hidden w-[250px] shrink-0 md:flex md:flex-col">
      <div className="flex items-center gap-3 px-6 pb-6 pt-7">
        <BrandMark />
        <span className="text-lg font-semibold tracking-tight">Agencia Web AI</span>
      </div>
      <nav className="flex-1 overflow-y-auto px-4 pb-6" aria-label="Principal">
        {groups.map((group, i) => (
          <div key={group.caption} className={cn(i > 0 && "mt-7")}>
            <p className="px-3 pb-2 text-sm text-muted-foreground">
              {group.caption}
            </p>
            {group.items.map(({ label, icon: Icon, href }) => {
              const active = href
                ? href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(href)
                : false;
              const cls = cn(
                "mb-1 flex h-11 items-center gap-3 rounded-nav border border-transparent px-3 text-[0.9375rem] transition-[background-color,border-color,box-shadow] duration-150",
                active
                  ? "border-[var(--glass-edge)] bg-white/70 font-medium text-sidebar-accent-foreground shadow-[inset_0_1px_0_#fff,0_10px_22px_-16px_rgba(110,70,45,0.6)]"
                  : href
                    ? "text-sidebar-foreground/80 hover:bg-white/45 hover:text-sidebar-foreground"
                    : "cursor-not-allowed text-muted-foreground/70",
              );
              const icon = (
                <Icon
                  className={cn("size-5", active ? "text-copper-ink" : "opacity-70")}
                  strokeWidth={1.75}
                  aria-hidden
                />
              );
              return href ? (
                <Link
                  key={label}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cls}
                >
                  {icon}
                  {label}
                </Link>
              ) : (
                <span key={label} aria-disabled="true" className={cls}>
                  {icon}
                  {label}
                </span>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}

/** Navegación del panel en pantallas chicas, donde la barra lateral no entra. */
export function MobileNav() {
  const pathname = usePathname();
  const links = groups.flatMap((g) => g.items).filter((i) => i.href);
  return (
    <nav
      aria-label="Principal"
      className="flex gap-1.5 overflow-x-auto px-4 pb-1 pt-1 md:hidden"
    >
      {links.map(({ label, href }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href!);
        return (
          <Link
            key={label}
            href={href!}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 shrink-0 items-center rounded-full border px-4 text-sm transition-colors duration-150",
              active
                ? "border-[var(--glass-edge)] bg-white/80 font-medium text-sidebar-accent-foreground"
                : "border-transparent text-sidebar-foreground/75 hover:bg-white/45",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
