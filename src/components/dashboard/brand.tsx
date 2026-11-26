import { cn } from "@/lib/utils";

/** Marca del estudio, como letra de toldo: angosta y en mayúsculas. */
export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("brand-display inline-flex items-baseline gap-1.5 text-[22px]", className)}>
      TRM<span className="font-[450] tracking-[0.04em]">Estudio</span>
    </span>
  );
}
