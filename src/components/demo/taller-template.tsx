import type { CSSProperties } from "react";
import type { DemoContent } from "@/lib/demos/content";
import { telHref } from "@/lib/demos/content";
import { accentFor, firstLine, fitVw, mapsHref, splitLines } from "./kit/accent";
import { mono, shoulders } from "./kit/fonts";
import { Gauge } from "./kit/gauge";
import { Grain } from "./kit/grain";
import { Marquee } from "./kit/marquee";

const display = "font-[family-name:var(--font-shoulders)] font-black uppercase";
const monoCls = "font-[family-name:var(--font-mono-demo)]";
const pad = "px-[clamp(20px,5vw,72px)]";
const label = `${monoCls} text-xs font-medium uppercase tracking-[0.2em]`;

const btnBase =
  "inline-flex items-center gap-2 px-7 py-4 text-sm font-bold uppercase tracking-[0.14em] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--accent)";

const HAZARD =
  "repeating-linear-gradient(-45deg, var(--accent) 0 16px, var(--ink) 16px 32px)";
const BLUEPRINT =
  "linear-gradient(var(--grid) 1px, transparent 1px), linear-gradient(90deg, var(--grid) 1px, transparent 1px)";

/** Marca de esquina de plano técnico. */
function Corner({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute h-5 w-5 border-(--accent) ${className}`}
    />
  );
}

export function TallerTemplate({ content }: { content: DemoContent }) {
  const { accent, ink: onAccent } = accentFor(content.businessName);
  const tel = telHref(content.phone);
  const maps = mapsHref(content.address);
  const lines = splitLines(content.businessName);
  const hoursLine = firstLine(content.hours);
  const style = {
    "--ink": "#0d0f11",
    "--ink-2": "#15191d",
    "--steel": "#e4e7ea",
    "--muted": "#8d959c",
    "--accent": accent,
    "--on-accent": onAccent,
    "--grid": "rgba(255,255,255,0.045)",
    "--fs-m": `${fitVw(lines, 17, 88)}vw`,
    "--fs-d": `${fitVw(lines, 13, 54)}vw`,
  } as CSSProperties;

  return (
    <div
      style={style}
      className={`${shoulders.variable} ${mono.variable} relative overflow-hidden bg-(--ink) text-base leading-relaxed text-(--steel)`}
    >
      <Grain opacity={0.06} />

      {(content.address || content.phone || hoursLine) && (
        <div
          className={`${pad} ${monoCls} relative z-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-white/10 py-2.5 text-[11px] uppercase tracking-[0.16em] text-(--muted)`}
        >
          <span className="flex items-center gap-2">
            <span className="demo-pulse h-2 w-2 rounded-full bg-(--accent)" aria-hidden="true" />
            {[content.address, content.phone].filter(Boolean).join("  ·  ")}
          </span>
          {hoursLine && <span>{hoursLine}</span>}
        </div>
      )}

      <header className={`${pad} relative z-10 flex items-center justify-between py-5`}>
        <span className={`${display} text-2xl tracking-[0.04em]`}>{content.businessName}</span>
        {tel && (
          <a
            href={tel}
            className={`${btnBase} bg-(--accent) text-(--on-accent) max-md:hidden`}
          >
            {content.ctaLabel}
          </a>
        )}
      </header>

      <section
        className={`${pad} relative z-10 grid items-center gap-10 pb-[clamp(56px,8vw,120px)] pt-[clamp(24px,4vw,64px)] md:grid-cols-[1.25fr_0.75fr]`}
      >
        <div>
          {content.tagline && (
            <p className={`${label} demo-rise mb-5 text-(--accent)`}>{content.tagline}</p>
          )}
          <p
            role="heading"
            aria-level={1}
            className={`${display} text-[length:var(--fs-m)] leading-[0.84] tracking-[-0.005em] md:text-[length:var(--fs-d)]`}
          >
            {lines.map((l, i) => (
              <span key={i} className="block overflow-hidden pb-[0.04em]">
                <span className="demo-line" style={{ "--d": `${i * 110}ms` } as CSSProperties}>
                  {l}
                </span>
              </span>
            ))}
          </p>
          {content.about && (
            <p
              className="demo-rise mt-8 max-w-[44ch] text-lg text-(--muted)"
              style={{ "--d": "450ms" } as CSSProperties}
            >
              {content.about}
            </p>
          )}
          <div
            className="demo-rise mt-9 flex flex-wrap gap-4"
            style={{ "--d": "600ms" } as CSSProperties}
          >
            {tel && (
              <a href={tel} className={`${btnBase} bg-(--accent) text-(--on-accent)`}>
                {content.ctaLabel} {content.phone}
              </a>
            )}
            {maps && (
              <a
                href={maps}
                target="_blank"
                rel="noopener noreferrer"
                className={`${btnBase} border border-white/30 hover:border-(--accent) hover:text-(--accent)`}
              >
                Cómo llegar ↗
              </a>
            )}
          </div>
        </div>
        <div className="demo-rise mx-auto w-full max-w-[26rem] text-(--steel)" style={{ "--d": "300ms" } as CSSProperties}>
          <Gauge className="h-auto w-full" />
        </div>
      </section>

      <div aria-hidden="true" className="relative z-10 h-4 w-full" style={{ backgroundImage: HAZARD }} />

      {content.services.length > 0 && (
        <>
          <Marquee className="relative z-10 border-b border-white/10 py-5">
            {content.services.map((s) => (
              <span key={s.name} className="flex items-center">
                <span
                  className={`${display} text-[clamp(2.25rem,6vw,5rem)] leading-none text-transparent [-webkit-text-stroke:1.5px_var(--steel)]`}
                >
                  {s.name}
                </span>
                <span aria-hidden="true" className="mx-8 h-3 w-3 rotate-45 bg-(--accent)" />
              </span>
            ))}
          </Marquee>

          <section className={`${pad} relative z-10 py-[clamp(56px,8vw,120px)]`} aria-labelledby="demo-servicios">
            <div className="demo-reveal mb-10 flex items-end justify-between gap-6">
              <h2 id="demo-servicios" className={`${display} text-[clamp(2.5rem,6vw,5rem)] leading-none`}>
                Qué hacemos
              </h2>
              <span className={`${label} hidden text-(--muted) md:block`}>
                {String(content.services.length).padStart(2, "0")} servicios
              </span>
            </div>
            <ul className="m-0 grid list-none gap-px bg-white/10 p-0 sm:grid-cols-2 lg:grid-cols-4">
              {content.services.map((s, i) => (
                <li
                  key={s.name}
                  className="demo-reveal group relative min-h-52 bg-(--ink) p-7 transition-colors duration-300 hover:bg-(--ink-2)"
                >
                  <span
                    aria-hidden="true"
                    className={`${display} block text-7xl leading-none text-transparent transition-colors duration-300 [-webkit-text-stroke:1.5px_var(--muted)] group-hover:[-webkit-text-stroke-color:var(--accent)]`}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className={`${display} mt-10 text-3xl leading-none tracking-[0.02em]`}>{s.name}</h3>
                  {s.description && <p className="mt-3 text-(--muted)">{s.description}</p>}
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 h-1 w-0 bg-(--accent) transition-[width] duration-300 group-hover:w-full"
                  />
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <section
        className={`${pad} relative z-10 py-[clamp(56px,8vw,120px)]`}
        style={{ backgroundImage: BLUEPRINT, backgroundSize: "48px 48px" }}
        aria-labelledby="demo-contacto"
      >
        <div className="demo-reveal relative border border-white/15 bg-(--ink)/80 p-[clamp(24px,5vw,72px)]">
          <Corner className="-left-px -top-px border-l-2 border-t-2" />
          <Corner className="-right-px -top-px border-r-2 border-t-2" />
          <Corner className="-bottom-px -left-px border-b-2 border-l-2" />
          <Corner className="-bottom-px -right-px border-b-2 border-r-2" />
          <h2 id="demo-contacto" className={`${label} mb-6 text-(--accent)`}>
            Pedí tu turno
          </h2>
          {tel && (
            <a
              href={tel}
              className={`${display} block text-[clamp(2.75rem,9vw,8rem)] leading-[0.9] tracking-[-0.01em] transition-colors duration-200 hover:text-(--accent) focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--accent)`}
            >
              {content.phone}
            </a>
          )}
          <dl className="mt-10 grid gap-8 md:grid-cols-2">
            {content.address && (
              <div>
                <dt className={`${label} text-(--muted)`}>Dirección</dt>
                <dd className="mt-2 text-2xl font-semibold">{content.address}</dd>
              </div>
            )}
            {content.hours && (
              <div>
                <dt className={`${label} text-(--muted)`}>Horarios</dt>
                <dd className="mt-2 whitespace-pre-line text-2xl font-semibold">{content.hours}</dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      <footer className="relative z-10 overflow-hidden pt-10">
        <p
          aria-hidden="true"
          className={`${display} -mb-[0.04em] whitespace-nowrap pt-[0.06em] text-center leading-[0.8] text-(--steel)/90`}
          style={{ fontSize: `min(${fitVw([content.businessName], 24, 88)}vw, 22rem)` }}
        >
          {content.businessName}
        </p>
        <p className={`${pad} ${monoCls} relative z-10 bg-(--ink) py-4 text-xs text-(--muted)`}>
          Propuesta de sitio web para {content.businessName}.
        </p>
      </footer>

      {tel && (
        <div className="sticky bottom-0 z-30 grid grid-cols-2 bg-(--accent) text-center text-sm font-bold uppercase tracking-[0.14em] text-(--on-accent) md:hidden">
          <a href={tel} className="border-r border-black/30 py-4">
            {content.ctaLabel}
          </a>
          {maps ? (
            <a href={maps} target="_blank" rel="noopener noreferrer" className="py-4">
              Cómo llegar
            </a>
          ) : (
            <span className="py-4 opacity-60">Cómo llegar</span>
          )}
        </div>
      )}
    </div>
  );
}
