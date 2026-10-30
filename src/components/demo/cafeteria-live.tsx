"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useReducedMotion } from "./kit/use-reduced-motion";
import { localNow, parseSchedule, statusAt, type OpenStatus } from "@/lib/demos/hours";

const R = 46;
const C = 2 * Math.PI * R;

/** Reloj de 24 h: el anillo marca las franjas de apertura de hoy y el punto, la hora actual. Solo si el horario se puede leer. */
export function OpenNow({ hours }: { hours: string }) {
  const schedule = parseSchedule(hours);
  const [now, setNow] = useState<{ day: number; minutes: number } | null>(null);

  useEffect(() => {
    const tick = () => setNow(localNow(new Date()));
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);

  if (!schedule) return null;
  const status: OpenStatus | null = now ? statusAt(schedule, now.day, now.minutes) : null;
  const windows = now ? schedule[now.day] : [];
  const angle = now ? (now.minutes / 1440) * 360 : 0;

  return (
    <div className="flex items-center gap-5" aria-live="polite">
      <svg viewBox="0 0 120 120" className="h-28 w-28 shrink-0" aria-hidden="true">
        <circle cx="60" cy="60" r={R} fill="none" stroke="var(--field-2)" strokeWidth="14" />
        {windows.map(([a, b]) => (
          <circle
            key={a}
            cx="60"
            cy="60"
            r={R}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="14"
            strokeDasharray={`${((b - a) / 1440) * C} ${C}`}
            strokeDashoffset={-(a / 1440) * C}
            transform="rotate(-90 60 60)"
          />
        ))}
        {now && (
          <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: "60px 60px" }}>
            <circle cx="60" cy="8" r="9" fill="var(--ink)" />
          </g>
        )}
      </svg>
      <p className="min-h-[3.2em] max-w-[18ch] text-(length:--step-lead) font-medium leading-tight">
        {status ? status.text : "Horarios de hoy"}
      </p>
    </div>
  );
}

export type Slide = { src: string; alt: string; caption: string; focus?: string };

/** Un solo marco circular cuyo contenido cambia: se mueve solo y un toque pasa a la siguiente. */
export function Frame({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const still = useReducedMotion();

  useEffect(() => {
    if (still) return;
    const id = setInterval(() => setI((n) => (n + 1) % slides.length), 3000);
    return () => clearInterval(id);
  }, [still, slides.length]);

  return (
    <figure className="m-0 flex flex-col items-center">
      <button
        type="button"
        onClick={() => setI((n) => (n + 1) % slides.length)}
        aria-label="Ver la foto siguiente"
        className="relative block aspect-square w-[min(72vw,26rem)] cursor-pointer overflow-hidden rounded-full border-0 bg-(--field-1) p-0 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--accent)"
      >
        {slides.map((s, k) => (
          <Image
            key={s.src}
            src={s.src}
            alt={s.alt}
            width={900}
            height={900}
            sizes="(min-width: 768px) 26rem, 72vw"
            style={{ objectPosition: s.focus ?? "50% 50%" }}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[600ms] ${k === i ? "opacity-100" : "opacity-0"}`}
          />
        ))}
      </button>
      <figcaption className="mt-5 min-h-[1.6em] text-center text-(length:--step-small)" aria-live="off">
        {slides[i].caption}
      </figcaption>
    </figure>
  );
}
