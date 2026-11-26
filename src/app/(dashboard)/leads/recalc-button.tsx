"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

/** Botón de "Recalcular scores": avisa mientras corre, porque recorre todos los prospectos. */
export function RecalcButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="ghost" disabled={pending} aria-live="polite">
      {pending ? "Recalculando…" : "Recalcular scores"}
    </Button>
  );
}
