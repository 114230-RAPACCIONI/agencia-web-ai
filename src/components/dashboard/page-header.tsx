import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

type Crumb = { href: string; label: string };

/** Encabezado de pantalla: migas opcionales, título, una línea de contexto y lo que va a la derecha. */
export function PageHeader({
  title,
  subtitle,
  back,
  children,
  className,
  nameTitle = false,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  back?: Crumb;
  children?: React.ReactNode;
  className?: string;
  /** Título con el nombre de un negocio: va angosto, como en la vidriera. */
  nameTitle?: boolean;
}) {
  return (
    <header className={cn("mb-5", className)}>
      {back && (
        <Link
          href={back.href}
          className="mb-3 inline-flex min-h-8 items-center gap-1 text-[13px] text-ink-2 hover:text-ink hover:underline max-md:min-h-11"
        >
          <ChevronLeft className="size-4" aria-hidden />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1
            className={cn(
              "text-[28px] leading-[1.1] font-bold tracking-[-0.02em] max-md:text-[26px]",
              nameTitle && "name-display text-[40px] tracking-[-0.005em] max-md:text-[34px]",
            )}
          >
            {title}
          </h1>
          {subtitle && <div className="mt-1.5 text-[15px] text-ink-2">{subtitle}</div>}
        </div>
        {children && <div className="flex flex-wrap items-center gap-3 md:ml-auto">{children}</div>}
      </div>
    </header>
  );
}
