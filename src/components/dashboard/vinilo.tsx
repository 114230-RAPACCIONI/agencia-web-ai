"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { ShopState } from "@/lib/ui/today";

/**
 * Vinilo de la marquesina. El barrido corre solo cuando el estado pasa a "publicada" con la pantalla abierta
 * (al publicar): al entrar a una pantalla, el vinilo ya está puesto.
 */
export function Vinilo({ state, className, children }: { state: ShopState; className?: string; children: React.ReactNode }) {
  const [prev, setPrev] = useState(state);
  const [sweep, setSweep] = useState(false);
  if (prev !== state) {
    setPrev(state);
    setSweep(state === "publicada");
  }
  return (
    <span
      onAnimationEnd={() => setSweep(false)}
      className={cn(
        "shrink-0 rounded-[3px] border px-[7px] py-[3px] text-xs font-semibold tracking-[0.06em] uppercase",
        state === "publicada" ? "border-action bg-action text-ink" : "border-white/55 text-white",
        sweep && "vinilo-sweep",
        className,
      )}
    >
      {children}
    </span>
  );
}
