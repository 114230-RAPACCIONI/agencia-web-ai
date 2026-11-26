import { cn } from "@/lib/utils";
import { TONE_CLASS, statusText, statusTone, type StatusKind, type Tone } from "@/lib/ui/status-tone";

/** Etiqueta de estado con el tono que le toca (src/lib/ui/status-tone.ts). */
export function StatusBadge({
  kind,
  status,
  label,
  className,
}: {
  kind: StatusKind;
  status: string;
  /** Reemplaza la etiqueta por defecto (por ejemplo, "Respondió hace 2 h"). */
  label?: string;
  className?: string;
}) {
  return <ToneTag tone={statusTone(kind, status)} className={className}>{label ?? statusText(kind, status)}</ToneTag>;
}

export function ToneTag({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return <span className={cn("chip", TONE_CLASS[tone], className)}>{children}</span>;
}
