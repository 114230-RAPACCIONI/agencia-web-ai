"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "./kit/use-reduced-motion";

/** Un compás de respiración (4 s adentro, 4 s afuera) que se prende y se apaga: la cosa viva de la página. */
export function Breath() {
  const [on, setOn] = useState(false);
  const [inhale, setInhale] = useState(true);
  const still = useReducedMotion();

  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => setInhale((v) => !v), 4000);
    return () => clearInterval(id);
  }, [on]);

  const big = on && inhale;
  return (
    <button
      type="button"
      onClick={() => {
        setOn((v) => !v);
        setInhale(true);
      }}
      aria-pressed={on}
      className="group flex items-center gap-5 rounded-full bg-(--surface) py-3 pl-3 pr-8 text-left transition-colors duration-200 hover:bg-(--field) focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--accent)"
    >
      <span className="relative flex h-16 w-16 shrink-0 items-center justify-center" aria-hidden="true">
        <span
          className="absolute inset-0 rounded-full bg-(--field)"
          style={{
            transform: `scale(${big ? 1 : 0.55})`,
            transition: still ? "none" : "transform 4s ease-in-out",
          }}
        />
        <span className="relative h-3 w-3 rounded-full bg-(--ink)" />
      </span>
      <span className="text-(length:--step-body) font-medium" aria-live="polite">
        {on ? (inhale ? "Inhalá" : "Exhalá") : "Respirá un momento"}
      </span>
    </button>
  );
}
