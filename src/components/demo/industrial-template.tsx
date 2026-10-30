import type { CSSProperties } from "react";
import type { DemoContent } from "@/lib/demos/content";
import { telHref } from "@/lib/demos/content";
import { mapsHref } from "./kit/accent";
import { ctaOf } from "./kit/cta";
import { archivo, mono } from "./kit/fonts";
import { Grain } from "./kit/grain";
import { Marquee } from "./kit/marquee";
import { Slot } from "./kit/slot";

const display = "font-[family-name:var(--font-archivo)] font-black uppercase tracking-[-0.03em] [font-stretch:125%]";
const body = "font-[family-name:var(--font-archivo)]";
const monoCls = "font-[family-name:var(--font-mono-demo)]";
const pad = "px-[clamp(20px,5vw,72px)]";
const label = `${monoCls} text-[11px] font-medium uppercase tracking-[0.2em]`;
const GRAIN =
  "repeating-linear-gradient(92deg, rgba(0,0,0,0.0) 0 7px, rgba(0,0,0,0.08) 7px 8px, rgba(0,0,0,0) 8px 19px, rgba(0,0,0,0.05) 19px 21px)";

/** Anillos de crecimiento: motivo decorativo que rota despacio. */
function Rings({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true" fill="none" stroke="currentColor">
      {Array.from({ length: 14 }, (_, i) => (
        <ellipse key={i} cx={200 + Math.sin(i) * 3} cy={200 + Math.cos(i * 1.3) * 3} rx={14 + i * 13.5} ry={12 + i * 13} strokeWidth={i % 4 === 0 ? 2.5 : 1.2} strokeOpacity={0.9 - i * 0.04} />
      ))}
      <path d="M200 200 L392 188" strokeWidth="1" strokeOpacity=".5" />
    </svg>
  );
}

export function IndustrialTemplate({ content }: { content: DemoContent }) {
  const tel = telHref(content.phone);
  const maps = mapsHref(content.address);
  const cta = ctaOf(content);
  const ext = cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const style = {
    "--wood": "#b98a55",
    "--wood-dark": "#5a3a1e",
    "--ink": "#171310",
    "--paper": "#efe6d6",
    "--muted": "#9c8f7c",
    "--accent": "#ff6b1a",
  } as CSSProperties;
  const words = content.businessName.split(/\s+/);

  return (
    <div style={style} className={`${archivo.variable} ${mono.variable} ${body} relative overflow-hidden bg-(--ink) text-base leading-relaxed text-(--paper)`}>
      <Grain opacity={0.07} />

      <div className={`${pad} ${label} relative z-10 flex flex-wrap justify-between gap-2 bg-(--accent) py-2 text-(--ink)`}>
        <span>{[content.address, content.phone].filter(Boolean).join("  ·  ")}</span>
        <span>{content.tagline}</span>
      </div>

      <header className={`${pad} relative z-10 flex items-center justify-between py-5`}>
        <span className={`${display} text-xl`}>{content.businessName}</span>
        {cta.href && <a href={cta.href} {...ext} className="bg-(--paper) px-6 py-3 text-sm font-extrabold uppercase tracking-[0.12em] text-(--ink) transition-colors duration-200 hover:bg-(--accent) max-md:hidden">Pedir cotización</a>}
      </header>

      <section className={`${pad} relative z-10 grid items-center gap-8 pb-[clamp(56px,8vw,130px)] pt-[clamp(24px,4vw,64px)] md:grid-cols-[1.3fr_0.7fr]`}>
        <div>
          <p className={`${label} demo-rise mb-5 text-(--accent)`}>Fabricación · Industria</p>
          <p role="heading" aria-level={1} className={`${display} text-[clamp(2.75rem,9vw,9rem)] leading-[0.88]`}>
            {words.map((w, i) => (
              <span key={i} className="block overflow-hidden pb-[0.05em]">
                <span className="demo-line" style={{ "--d": `${i * 120}ms` } as CSSProperties}>{w}</span>
              </span>
            ))}
          </p>
          {content.about && <p className="demo-rise mt-8 max-w-[46ch] text-xl text-(--muted)" style={{ "--d": "450ms" } as CSSProperties}>{content.about}</p>}
          <div className="demo-rise mt-9 flex flex-wrap gap-3" style={{ "--d": "600ms" } as CSSProperties}>
            {cta.href && <a href={cta.href} {...ext} className="bg-(--accent) px-8 py-4 text-sm font-extrabold uppercase tracking-[0.12em] text-(--ink) transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--paper)">Pedir cotización</a>}
            {maps && <a href={maps} target="_blank" rel="noopener noreferrer" className="border border-white/30 px-8 py-4 text-sm font-extrabold uppercase tracking-[0.12em] transition-colors duration-200 hover:border-(--accent) hover:text-(--accent)">Cómo llegar ↗</a>}
          </div>
        </div>
        <Rings className="demo-spin mx-auto h-auto w-full max-w-sm text-(--wood) [animation-duration:90s]" />
      </section>

      <div aria-hidden="true" className="relative z-10 h-6 w-full bg-(--wood)" style={{ backgroundImage: GRAIN }} />

      {content.services.length > 0 && (
        <>
          <Marquee className="relative z-10 bg-(--paper) py-5 text-(--ink)">
            {content.services.map((s) => (
              <span key={s.name} className="flex items-center">
                <span className={`${display} text-[clamp(1.75rem,4vw,3.25rem)] leading-none`}>{s.name}</span>
                <span aria-hidden="true" className="mx-8 h-3 w-3 bg-(--accent)" />
              </span>
            ))}
          </Marquee>

          <section className={`${pad} relative z-10 grid gap-10 py-[clamp(64px,9vw,140px)] md:grid-cols-[0.8fr_1.2fr]`} aria-labelledby="demo-servicios">
            <div className="md:sticky md:top-10 md:self-start">
              <h2 id="demo-servicios" className={`${display} demo-reveal text-[clamp(2.25rem,5vw,4.5rem)] leading-[0.92]`}>Qué <span className="text-(--accent)">hacemos</span></h2>
              <Slot label="Tu planta / producto" className="mt-8 hidden aspect-[4/3] border border-white/15 text-(--wood) md:block" />
            </div>
            <ul className="m-0 list-none p-0">
              {content.services.map((s, i) => (
                <li key={s.name} className="demo-reveal group grid grid-cols-[3.5rem_1fr] gap-4 border-t-2 border-white/15 py-8 transition-colors duration-300 hover:border-(--accent)">
                  <span className={`${monoCls} text-sm text-(--accent)`}>{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className={`${display} text-[clamp(1.5rem,3vw,2.5rem)] leading-none transition-transform duration-300 group-hover:translate-x-2`}>{s.name}</h3>
                    {s.description && <p className="mt-3 max-w-[50ch] text-(--muted)">{s.description}</p>}
                  </div>
                </li>
              ))}
              <li aria-hidden="true" className="border-t-2 border-white/15" />
            </ul>
          </section>
        </>
      )}

      <section className={`${pad} relative z-10 bg-(--wood) py-[clamp(56px,9vw,130px)] text-(--ink)`} style={{ backgroundImage: GRAIN }} aria-labelledby="demo-contacto">
        <h2 id="demo-contacto" className={`${label} mb-6`}>Contacto comercial</h2>
        {tel && <a href={tel} className={`${display} demo-reveal block text-[clamp(2.25rem,8vw,7.5rem)] leading-[0.92] transition-colors duration-200 hover:text-(--paper) focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--ink)`}>{content.phone}</a>}
        <dl className="mt-10 grid gap-8 md:grid-cols-2">
          {content.address && <div><dt className={`${label} opacity-70`}>Planta / depósito</dt><dd className="mt-2 text-2xl font-extrabold">{content.address}</dd></div>}
          {content.hours && <div><dt className={`${label} opacity-70`}>Horarios</dt><dd className="mt-2 whitespace-pre-line text-2xl font-extrabold">{content.hours}</dd></div>}
        </dl>
      </section>

      <footer className={`${pad} ${monoCls} relative z-10 py-5 text-xs text-(--muted)`}>Propuesta de sitio web para {content.businessName}.</footer>

      {cta.href && (
        <div className="sticky bottom-0 z-30 grid grid-cols-2 bg-(--accent) text-center text-sm font-extrabold uppercase tracking-[0.12em] text-(--ink) md:hidden">
          <a href={cta.href} {...ext} className="border-r border-black/25 py-4">Cotizar</a>
          {maps ? <a href={maps} target="_blank" rel="noopener noreferrer" className="py-4">Cómo llegar</a> : <span className="py-4 opacity-60">Cómo llegar</span>}
        </div>
      )}
    </div>
  );
}
