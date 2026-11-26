import { cn } from "@/lib/utils";
import { scoreSteps } from "@/lib/ui/chart-scale";

/** Score como rampa de 5 escalones más la cifra. */
export function ScoreRamp({ score, className }: { score: number | null | undefined; className?: string }) {
  const on = scoreSteps(score);
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[13px] font-semibold tabular-nums", className)}>
      <span aria-hidden className="inline-flex gap-0.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <i key={i} className={cn("h-3 w-[7px] rounded-[1.5px]", i < on ? "bg-toldo" : "bg-track")} />
        ))}
      </span>
      <span>
        <span className="sr-only">Score </span>
        {score ?? "—"}
      </span>
    </span>
  );
}
