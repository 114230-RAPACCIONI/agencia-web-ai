import { cn } from "@/lib/utils";
import { DEMO_STEPS } from "@/lib/ui/next-action";
import { stepText } from "@/lib/ui/demos";

/** Los pasos de la demo en chico, para una fila: hechos en verde claro, el actual en tinta. */
export function StepMeter({ step, className }: { step: number | null; className?: string }) {
  return (
    <span role="img" aria-label={stepText(step)} className={cn("inline-flex gap-[3px]", className)}>
      {DEMO_STEPS.map((s, i) => (
        <i
          key={s}
          className={cn(
            "h-1.5 w-3 rounded-full",
            step === null ? "bg-track" : i < step ? "bg-toldo/45" : i === step ? "bg-ink" : "bg-track",
          )}
        />
      ))}
    </span>
  );
}
