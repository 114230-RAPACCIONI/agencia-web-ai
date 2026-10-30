"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ScrollBehavior } from "@/lib/demos/design-spec";
import { useReducedMotion } from "../kit/use-reduced-motion";
import "./generated.css";

/**
 * Envuelve un capítulo. El contenido ya viene en el HTML del servidor; después de hidratar,
 * los hijos directos se "arman" y aparecen al entrar en pantalla (transform/opacity, 280 ms).
 */
export function Chapter({
  scroll,
  children,
  className,
  style,
}: {
  scroll: ScrollBehavior;
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [armed, setArmed] = useState(false);
  const [seen, setSeen] = useState(false);
  const animated = scroll === "reveal" || scroll === "stagger";

  useEffect(() => {
    if (!animated || reduced || !ref.current) return;
    const el = ref.current;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    // Los capítulos que ya están a la vista no parpadean: se muestran sin armar.
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.85) setSeen(true);
    setArmed(true);
    return () => io.disconnect();
  }, [animated, reduced]);

  return (
    <section
      ref={ref}
      className={className}
      style={style}
      data-reveal={animated ? scroll : undefined}
      data-armed={armed && animated && !reduced ? "true" : undefined}
      data-in={seen ? "true" : undefined}
    >
      {children}
    </section>
  );
}

/** Capa decorativa (nunca texto): se desplaza con el scroll. */
export function ParallaxLayer({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [-40, 40]);
  return (
    <motion.div ref={ref} aria-hidden className={className} style={reduced ? undefined : { y }}>
      {children}
    </motion.div>
  );
}

/** Línea que se dibuja según el avance del scroll por el capítulo. */
export function ProgressLine({ color }: { color: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%", "end 40%"] });
  return (
    <div ref={ref} aria-hidden style={{ width: 3, background: `${color}33`, alignSelf: "stretch", borderRadius: 2 }}>
      <motion.div
        style={{ height: "100%", background: color, borderRadius: 2, transformOrigin: "top", scaleY: reduced ? 1 : scrollYProgress }}
      />
    </div>
  );
}

/** Indicador de progreso de lectura, fijo arriba. */
export function ReadingProgress({ color }: { color: string }) {
  const { scrollYProgress } = useScroll();
  const reduced = useReducedMotion();
  if (reduced) return null;
  return (
    <motion.div
      aria-hidden
      style={{
        position: "fixed", top: 0, left: 0, right: 0, height: 3, background: color,
        transformOrigin: "left", scaleX: scrollYProgress, zIndex: 50,
      }}
    />
  );
}

/** Única sección fija: los pasos cambian según el scroll. Con movimiento reducido es una lista. */
export function PinSteps({
  steps,
  accent,
  ink,
  muted,
}: {
  steps: { name: string; description: string }[];
  accent: string;
  ink: string;
  muted: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useEffect(
    () =>
      scrollYProgress.on("change", (v) =>
        setActive(Math.min(steps.length - 1, Math.floor(v * steps.length))),
      ),
    [scrollYProgress, steps.length],
  );

  const list = (
    <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 20 }}>
      {steps.map((s, i) => (
        <li
          key={i}
          style={{
            opacity: reduced || i === active ? 1 : 0.35,
            transition: "opacity 240ms ease-out",
            display: "grid", gridTemplateColumns: "56px 1fr", gap: 12, alignItems: "baseline",
          }}
        >
          <span style={{ color: accent, fontSize: 28, fontFamily: "var(--gd-display)" }}>{String(i + 1).padStart(2, "0")}</span>
          <span>
            <strong style={{ display: "block", color: ink, fontSize: 22, fontFamily: "var(--gd-display)" }}>{s.name}</strong>
            {s.description && <span style={{ color: muted, display: "block", marginTop: 4 }}>{s.description}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
  if (reduced) return list;
  return (
    <div ref={ref} style={{ height: `${steps.length * 60 + 40}vh` }}>
      <div style={{ position: "sticky", top: 0, minHeight: "100vh", display: "flex", alignItems: "center" }}>{list}</div>
    </div>
  );
}
