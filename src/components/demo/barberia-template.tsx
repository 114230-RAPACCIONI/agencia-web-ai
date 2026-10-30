import type { CSSProperties } from "react";
import type { DemoContent } from "@/lib/demos/content";
import { telHref } from "@/lib/demos/content";
import { accentFor, firstLine, fitVw, mapsHref, splitLines } from "./kit/accent";
import { anton, instrument as serif } from "./kit/fonts";
import { BarberMotif } from "./kit/barber-motif";
import { Grain } from "./kit/grain";
import { Marquee } from "./kit/marquee";
import { SpinBadge } from "./kit/spin-badge";

const display = "font-[family-name:var(--font-anton)] uppercase";
const serifCls = "font-[family-name:var(--font-instrument)]";
const editorial = "font-[family-name:var(--font-instrument)] italic";
const pad = "px-[clamp(20px,5vw,72px)]";

/** Botón tipo sticker: borde de tinta y sombra desplazada. */
const stickerBase =
  "inline-flex items-center gap-2 border-2 px-6 py-3.5 font-semibold transition-transform duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--accent)";
const stickerLight = `${stickerBase} border-(--ink) bg-(--bone) text-(--ink) shadow-[5px_5px_0_var(--accent)]`;
const stickerDark = `${stickerBase} border-(--bone) bg-(--ink) text-(--bone) shadow-[5px_5px_0_var(--bone)]`;

const POLE =
  "repeating-linear-gradient(135deg, var(--accent) 0 18px, var(--bone) 18px 36px)";

function Diamond() {
  return (
    <svg viewBox="0 0 24 24" className="mx-8 h-5 w-5 shrink-0" aria-hidden="true">
      <path d="M12 1 23 12 12 23 1 12Z" fill="currentColor" />
    </svg>
  );
}

export function BarberiaTemplate({ content }: { content: DemoContent }) {
  const { accent, ink: onAccent } = accentFor(content.businessName);
  const tel = telHref(content.phone);
  const maps = mapsHref(content.address);
  const lines = splitLines(content.businessName);
  const vw = fitVw(lines);
  const oneLine = [content.businessName];
  const hoursLine = firstLine(content.hours);
  const style = {
    "--ink": "#100e0c",
    "--ink-2": "#1b1815",
    "--bone": "#ece6d9",
    "--accent": accent,
    "--on-accent": onAccent,
    "--muted": "#a39b8c",
  } as CSSProperties;

  return (
    <div
      style={style}
      className={`${anton.variable} ${serif.variable} relative overflow-hidden bg-(--ink) text-base leading-relaxed text-(--bone)`}
    >
      <Grain />

      {(content.address || content.phone || hoursLine) && (
        <div
          className={`${pad} relative z-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 bg-(--accent) py-2 text-xs font-semibold uppercase tracking-[0.14em] text-(--on-accent)`}
        >
          <span>{[content.address, content.phone].filter(Boolean).join("  ·  ")}</span>
          {hoursLine && <span>{hoursLine}</span>}
        </div>
      )}

      <header className={`${pad} relative z-10 flex items-center justify-between py-6`}>
        <span className={`${display} text-2xl tracking-wide`}>{content.businessName}</span>
        {tel && (
          <div className="hidden md:block">
            <a href={tel} className={`${stickerLight} text-sm uppercase tracking-wider`}>
              {content.ctaLabel}
            </a>
          </div>
        )}
      </header>

      <section className={`${pad} relative z-10 pb-[clamp(72px,10vw,150px)] pt-[clamp(24px,5vw,72px)]`}>
        {content.tagline && (
          <p className={`${editorial} demo-rise mb-2 text-[clamp(1.5rem,3.4vw,3rem)] leading-tight text-(--accent)`}>
            {content.tagline}
          </p>
        )}
        <p
          role="heading"
          aria-level={1}
          className={`${display} leading-[0.86] tracking-[-0.01em]`}
          style={{ fontSize: `min(${vw}vw, 24rem)` }}
        >
          {lines.map((l, i) => (
            <span key={i} className="block overflow-hidden pb-[0.04em]">
              <span className="demo-line" style={{ "--d": `${i * 110}ms` } as CSSProperties}>
                {l}
              </span>
            </span>
          ))}
        </p>
        {tel && (
          <div className="demo-rise mt-10 [--d:500ms] md:absolute md:bottom-[clamp(24px,4vw,56px)] md:right-[clamp(20px,5vw,72px)] md:mt-0">
            <SpinBadge
              text="Pedí tu turno"
              href={tel}
              label={`${content.ctaLabel}: ${content.phone}`}
              size={176}
              className="bg-(--accent) text-(--on-accent)"
            >
              <span className={`${display} block text-3xl leading-none`}>Llamar</span>
              <span className="mt-1 block text-[11px] font-semibold tracking-wider">{content.phone}</span>
            </SpinBadge>
          </div>
        )}
      </section>

      <div aria-hidden="true" className="relative z-10 h-6 w-full" style={{ backgroundImage: POLE }} />

      {content.services.length > 0 && (
        <>
          <Marquee className="relative z-10 border-b-2 border-(--bone)/20 py-5 text-(--bone)">
            {content.services.map((s) => (
              <span key={s.name} className="flex items-center">
                <span
                  className={`${display} text-[clamp(2.5rem,7vw,6rem)] leading-none text-transparent [-webkit-text-stroke:1.5px_var(--bone)]`}
                >
                  {s.name}
                </span>
                <Diamond />
              </span>
            ))}
          </Marquee>

          <section className={`${pad} demo-reveal relative z-10 py-[clamp(56px,8vw,120px)]`} aria-labelledby="demo-servicios">
            <h2 id="demo-servicios" className="mb-8 text-xs font-semibold uppercase tracking-[0.2em] text-(--accent)">
              Servicios
            </h2>
            <ul className="m-0 list-none p-0">
              {content.services.map((s, i) => (
                <li
                  key={s.name}
                  className="group grid grid-cols-[auto_1fr] items-center gap-x-5 gap-y-1 border-t-2 border-(--bone)/20 py-6 transition-colors duration-200 hover:bg-(--ink-2) md:grid-cols-[80px_1fr_1fr]"
                >
                  <span className="text-sm font-semibold tabular-nums text-(--accent)">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className={`${serifCls} text-[clamp(2rem,4.6vw,3.75rem)] leading-none tracking-[-0.01em] transition-transform duration-200 group-hover:translate-x-2`}>
                    {s.name}
                  </span>
                  {s.description && (
                    <span className="col-span-2 max-w-[44ch] text-(--muted) md:col-span-1 md:justify-self-end">
                      {s.description}
                    </span>
                  )}
                </li>
              ))}
              <li aria-hidden="true" className="border-t-2 border-(--bone)/20" />
            </ul>
          </section>
        </>
      )}

      {content.about && (
        <section className={`${pad} demo-reveal relative z-10 bg-(--bone) py-[clamp(64px,9vw,130px)] text-(--ink)`} aria-labelledby="demo-nosotros">
          <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-[1.15fr_0.85fr] md:gap-16">
            <div>
              <h2 id="demo-nosotros" className="mb-5 text-xs font-semibold uppercase tracking-[0.2em]">
                La casa
              </h2>
              <p className={`${editorial} max-w-[30ch] whitespace-pre-line text-[clamp(1.75rem,3.4vw,3rem)] leading-[1.12]`}>
                {content.about}
              </p>
              <span aria-hidden="true" className="mt-8 block h-3 w-40" style={{ backgroundImage: POLE }} />
            </div>
            <BarberMotif className="mx-auto w-full max-w-[22rem] text-(--ink)" />
          </div>
        </section>
      )}

      <section
        className={`${pad} demo-reveal relative z-10 bg-(--accent) py-[clamp(56px,9vw,130px)] text-(--on-accent)`}
        aria-labelledby="demo-contacto"
      >
        <h2 id="demo-contacto" className="mb-6 text-xs font-semibold uppercase tracking-[0.2em]">
          Visitanos
        </h2>
        {tel && (
          <a
            href={tel}
            className={`${serifCls} block text-[clamp(3rem,10vw,9rem)] leading-[0.92] tracking-[-0.02em] underline-offset-[0.08em] hover:underline focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--ink)`}
          >
            {content.phone}
          </a>
        )}
        <div className="mt-10 grid gap-8 md:grid-cols-2">
          {content.address && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] opacity-70">Dirección</p>
              <p className="mt-1 text-2xl font-semibold">{content.address}</p>
              {maps && (
                <a href={maps} target="_blank" rel="noopener noreferrer" className={`${stickerDark} mt-5`}>
                  Cómo llegar ↗
                </a>
              )}
            </div>
          )}
          {content.hours && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] opacity-70">Horarios</p>
              <p className="mt-1 whitespace-pre-line text-2xl font-semibold">{content.hours}</p>
            </div>
          )}
        </div>
      </section>

      <footer className="relative z-10 overflow-hidden pt-10">
        <p
          aria-hidden="true"
          className={`${display} -mb-[0.14em] whitespace-nowrap pt-[0.12em] text-center leading-[0.82] text-(--bone)/90`}
          style={{ fontSize: `min(${fitVw(oneLine, 24, 82)}vw, 22rem)` }}
        >
          {content.businessName}
        </p>
        <p className={`${pad} relative z-10 bg-(--ink) py-4 text-xs text-(--muted)`}>
          Propuesta de sitio web para {content.businessName}.
        </p>
      </footer>

      {tel && (
        <div className="sticky bottom-0 z-30 grid grid-cols-2 border-t-2 border-(--ink) bg-(--accent) text-center text-sm font-semibold uppercase tracking-wider text-(--on-accent) md:hidden">
          <a href={tel} className="border-r-2 border-(--ink) py-4">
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
