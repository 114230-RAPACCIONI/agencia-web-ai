import type { CSSProperties } from "react";
import type { DemoContent } from "@/lib/demos/content";
import { telHref } from "@/lib/demos/content";
import { mapsHref } from "./kit/accent";
import { ctaOf } from "./kit/cta";
import { bricolage, mono } from "./kit/fonts";
import { Grain } from "./kit/grain";
import { Slot } from "./kit/slot";

const display = "font-[family-name:var(--font-bricolage)] font-extrabold tracking-[-0.045em]";
const monoCls = "font-[family-name:var(--font-mono-demo)]";
const pad = "px-[clamp(20px,5vw,72px)]";
const label = `${monoCls} text-[11px] font-medium uppercase tracking-[0.22em]`;
const GRID =
  "linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px)";

/** Alzado lineal que se dibuja al cargar. Decorativo: no representa una obra real. */
function Elevation({ className = "" }: { className?: string }) {
  const seg = (d: string, delay: number, w = 2) => (
    <path d={d} pathLength={1} className="demo-draw" style={{ "--d": `${delay}ms` } as CSSProperties} strokeWidth={w} fill="none" stroke="currentColor" strokeLinecap="square" />
  );
  const floors = [0, 1, 2, 3];
  return (
    <svg viewBox="0 0 600 520" className={className} aria-hidden="true">
      {seg("M10 470 H590", 0)}
      {seg("M110 470 V90 H430 V470", 300, 3)}
      {seg("M430 190 H540 V470", 700, 3)}
      {seg("M110 90 L270 30 L430 90", 1100, 3)}
      {floors.map((i) => seg(`M110 ${190 + i * 70} H430`, 900 + i * 120, 1.5))}
      {floors.flatMap((i) =>
        [0, 1, 2].map((j) =>
          seg(
            `M${145 + j * 100} ${120 + i * 70} h58 v44 h-58 Z`,
            1300 + i * 150 + j * 60,
            1.5,
          ),
        ),
      )}
      {seg("M250 470 V410 H300 V470", 1900, 2)}
      {seg("M470 230 h30 v50 h-30Z M470 320 h30 v50 h-30Z", 1800, 1.5)}
      <path d="M10 500 H590 M10 492 V508 M590 492 V508" stroke="var(--accent)" strokeWidth="1.5" fill="none" />
    </svg>
  );
}

export function ConstructoraTemplate({ content }: { content: DemoContent }) {
  const tel = telHref(content.phone);
  const maps = mapsHref(content.address);
  const cta = ctaOf(content);
  const style = {
    "--paper": "#dedad1",
    "--ink": "#121212",
    "--accent": "#ff4b1f",
    "--muted": "#5f5d57",
    "--line": "rgba(18,18,18,0.07)",
  } as CSSProperties;
  const words = content.businessName.split(/\s+/);

  return (
    <div
      style={style}
      className={`${bricolage.variable} ${mono.variable} relative overflow-hidden bg-(--paper) text-base leading-relaxed text-(--ink)`}
    >
      <Grain opacity={0.07} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: GRID, backgroundSize: "64px 64px" }}
      />

      <header className={`${pad} ${label} relative z-10 flex items-center justify-between border-b border-(--ink)/20 py-4`}>
        <span>{content.tagline || "Arquitectura y obra"}</span>
        <span className="hidden md:block">{content.address}</span>
        {cta.href && (
          <a
            href={cta.href}
            {...(cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="bg-(--ink) px-4 py-2 text-(--paper) transition-colors duration-200 hover:bg-(--accent) hover:text-(--ink) max-md:hidden"
          >
            Contacto →
          </a>
        )}
      </header>

      <section className={`${pad} relative z-10 grid items-end gap-6 pb-[clamp(48px,7vw,110px)] pt-[clamp(32px,5vw,80px)] md:grid-cols-[1.1fr_0.9fr]`}>
        <div className="relative z-10">
          <p className={`${label} demo-rise mb-6 flex items-center gap-3`}>
            <span className="demo-grow h-px w-16 bg-(--accent)" aria-hidden="true" />
            Estudio · Obra · Dirección
          </p>
          <p
            role="heading"
            aria-level={1}
            className={`${display} text-[clamp(3.25rem,10.5vw,10rem)] leading-[0.86] lowercase`}
          >
            {words.map((w, i) => (
              <span key={i} className="block overflow-hidden pb-[0.06em]">
                <span className="demo-line" style={{ "--d": `${i * 120}ms` } as CSSProperties}>
                  {w}
                  {i === words.length - 1 && <span className="text-(--accent)">.</span>}
                </span>
              </span>
            ))}
          </p>
          {content.about && (
            <p className="demo-rise mt-8 max-w-[40ch] text-xl text-(--muted)" style={{ "--d": "500ms" } as CSSProperties}>
              {content.about}
            </p>
          )}
          <div className="demo-rise mt-8 flex flex-wrap gap-3" style={{ "--d": "650ms" } as CSSProperties}>
            {cta.href && (
              <a
                href={cta.href}
                {...(cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="bg-(--accent) px-7 py-4 text-sm font-bold uppercase tracking-[0.12em] text-(--ink) transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--ink)"
              >
                Pedí tu presupuesto
              </a>
            )}
            {maps && (
              <a href={maps} target="_blank" rel="noopener noreferrer" className="border border-(--ink) px-7 py-4 text-sm font-bold uppercase tracking-[0.12em] transition-colors duration-200 hover:bg-(--ink) hover:text-(--paper)">
                Cómo llegar ↗
              </a>
            )}
          </div>
        </div>
        <Elevation className="relative z-0 -mb-4 h-auto w-full text-(--ink) md:-ml-16" />
      </section>

      {content.services.length > 0 && (
        <section className={`${pad} relative z-10 border-t border-(--ink)/20 py-[clamp(56px,8vw,120px)]`} aria-labelledby="demo-servicios">
          <div className="demo-reveal mb-10 flex items-end justify-between">
            <h2 id="demo-servicios" className={`${display} text-[clamp(2.25rem,5.5vw,4.75rem)] leading-none`}>
              Qué hacemos
            </h2>
            <span className={`${label} text-(--muted)`}>({String(content.services.length).padStart(2, "0")})</span>
          </div>
          <ul className="m-0 list-none p-0">
            {content.services.map((s, i) => (
              <li key={s.name} className="demo-reveal group grid grid-cols-[3rem_1fr] items-center gap-x-4 border-t border-(--ink)/30 py-6 transition-colors duration-300 hover:bg-(--ink) hover:text-(--paper) md:grid-cols-[5rem_1fr_16rem] md:px-4">
                <span className={`${monoCls} text-sm text-(--accent)`}>{String(i + 1).padStart(2, "0")}</span>
                <span className={`${display} text-[clamp(1.75rem,4vw,3.5rem)] leading-none transition-transform duration-300 group-hover:translate-x-3`}>
                  {s.name}
                  {s.description && <span className="mt-2 block max-w-[48ch] text-base font-normal tracking-normal text-(--muted)">{s.description}</span>}
                </span>
                <Slot label="Tu obra acá" className="hidden h-20 translate-x-6 text-(--accent) opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 md:block" />
              </li>
            ))}
            <li aria-hidden="true" className="border-t border-(--ink)/30" />
          </ul>
        </section>
      )}

      <section className="relative z-10 overflow-hidden bg-(--ink) py-[clamp(48px,7vw,100px)] text-(--paper)" aria-label="Galería de obras">
        <div className={`${pad} demo-reveal mb-8 flex items-end justify-between`}>
          <h2 className={`${display} text-[clamp(2.25rem,5.5vw,4.75rem)] leading-none`}>Obras</h2>
          <span className={`${label} opacity-60`}>Reservado para tu portfolio →</span>
        </div>
        <div className={`${pad} flex snap-x gap-4 overflow-x-auto pb-4`}>
          {[
            "h-72 w-[min(78vw,26rem)]",
            "h-96 w-[min(70vw,20rem)]",
            "h-72 w-[min(86vw,32rem)]",
            "h-96 w-[min(70vw,22rem)]",
          ].map((c, i) => (
            <Slot key={i} label={`Obra ${String(i + 1).padStart(2, "0")}`} className={`${c} shrink-0 snap-start border border-white/20 text-(--paper) transition-colors duration-300 hover:border-(--accent) hover:text-(--accent)`} />
          ))}
        </div>
      </section>

      <section className={`${pad} relative z-10 py-[clamp(56px,9vw,130px)]`} aria-labelledby="demo-contacto">
        <h2 id="demo-contacto" className={`${label} mb-6 text-(--accent)`}>Hablemos de tu proyecto</h2>
        {tel && (
          <a href={tel} className={`${display} block text-[clamp(2.5rem,9vw,8.5rem)] leading-[0.92] transition-colors duration-200 hover:text-(--accent) focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--ink)`}>
            {content.phone}
          </a>
        )}
        <dl className="mt-10 grid gap-8 md:grid-cols-2">
          {content.address && (<div><dt className={`${label} text-(--muted)`}>Estudio</dt><dd className="mt-2 text-2xl font-semibold">{content.address}</dd></div>)}
          {content.hours && (<div><dt className={`${label} text-(--muted)`}>Horarios</dt><dd className="mt-2 whitespace-pre-line text-2xl font-semibold">{content.hours}</dd></div>)}
        </dl>
      </section>

      <footer className="relative z-10 border-t border-(--ink)/20 pt-8">
        <p aria-hidden="true" className={`${display} -mb-[0.1em] whitespace-nowrap text-center text-[clamp(3rem,15vw,13rem)] leading-[0.82] lowercase text-transparent [-webkit-text-stroke:1.5px_var(--ink)]`}>
          {content.businessName}
        </p>
        <p className={`${pad} ${monoCls} relative z-10 bg-(--paper) py-4 text-xs text-(--muted)`}>Propuesta de sitio web para {content.businessName}.</p>
      </footer>

      {cta.href && (
        <div className="sticky bottom-0 z-30 grid grid-cols-2 bg-(--ink) text-center text-sm font-bold uppercase tracking-[0.12em] text-(--paper) md:hidden">
          <a href={cta.href} className="border-r border-white/20 py-4">Contactar</a>
          {maps ? <a href={maps} target="_blank" rel="noopener noreferrer" className="py-4">Cómo llegar</a> : <span className="py-4 opacity-60">Cómo llegar</span>}
        </div>
      )}
    </div>
  );
}
