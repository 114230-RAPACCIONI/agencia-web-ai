import type { CSSProperties } from "react";
import type { DemoContent } from "@/lib/demos/content";
import { telHref } from "@/lib/demos/content";
import { mapsHref } from "./kit/accent";
import { ctaOf } from "./kit/cta";
import { spaceGrotesk } from "./kit/fonts";
import { Marquee } from "./kit/marquee";

const display = "font-[family-name:var(--font-space)] font-bold tracking-[-0.045em]";
const pad = "px-[clamp(20px,5vw,72px)]";
const label = "text-xs font-bold uppercase tracking-[0.22em]";
const DOTS = "radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)";

function Bolt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" fill="currentColor" /></svg>
  );
}

/** Lámpara con filamento que se dibuja y titila. Decorativa. */
function Bulb({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 400" className={className} aria-hidden="true" fill="none">
      <defs>
        <radialGradient id="glow" cx="50%" cy="38%" r="55%">
          <stop offset="0" stopColor="#e8ff2a" stopOpacity=".55" />
          <stop offset="1" stopColor="#e8ff2a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="150" cy="150" r="145" fill="url(#glow)" className="demo-flicker" />
      <path pathLength={1} className="demo-draw" d="M105 250 C60 215 55 140 95 95 C130 58 170 58 205 95 C245 140 240 215 195 250 Z" stroke="#f4f4ef" strokeWidth="4" strokeLinejoin="round" />
      <path pathLength={1} className="demo-draw" style={{ "--d": "700ms" } as CSSProperties} d="M120 250 H180 M125 270 H175 M132 290 H168 M142 310 H158" stroke="#f4f4ef" strokeWidth="5" strokeLinecap="round" />
      <path pathLength={1} className="demo-draw demo-flicker" style={{ "--d": "1100ms" } as CSSProperties} d="M128 248 V190 L142 150 L158 190 L172 150 L172 248" stroke="#e8ff2a" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ElectricaTemplate({ content }: { content: DemoContent }) {
  const tel = telHref(content.phone);
  const maps = mapsHref(content.address);
  const cta = ctaOf(content);
  const ext = cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const style = { "--bg": "#0a0a0b", "--volt": "#e8ff2a", "--ink": "#f4f4ef", "--muted": "#8c8c86", "--card": "#131315" } as CSSProperties;
  const words = content.businessName.split(/\s+/);

  return (
    <div style={style} className={`${spaceGrotesk.variable} font-[family-name:var(--font-space)] relative overflow-hidden bg-(--bg) text-base leading-relaxed text-(--ink)`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ backgroundImage: DOTS, backgroundSize: "28px 28px" }} />

      <header className={`${pad} relative z-10 flex items-center justify-between py-6`}>
        <span className="flex items-center gap-2 text-xl font-bold tracking-[-0.02em]"><Bolt className="h-5 w-5 text-(--volt)" />{content.businessName}</span>
        {cta.href && <a href={cta.href} {...ext} className="rounded-full bg-(--volt) px-6 py-2.5 text-sm font-bold text-(--bg) transition-transform duration-200 hover:-translate-y-0.5 max-md:hidden">Pedir presupuesto</a>}
      </header>

      <section className={`${pad} relative z-10 grid items-center gap-6 pb-[clamp(56px,8vw,120px)] pt-[clamp(16px,3vw,48px)] md:grid-cols-[1.2fr_0.8fr]`}>
        <div>
          <p className={`${label} demo-rise mb-6 flex items-center gap-2 text-(--volt)`}><Bolt className="demo-pulse h-4 w-4" />{content.tagline || "Soluciones eléctricas"}</p>
          <p role="heading" aria-level={1} className={`${display} text-[clamp(3rem,9.5vw,9.5rem)] leading-[0.88]`}>
            {words.map((w, i) => (
              <span key={i} className="block overflow-hidden pb-[0.06em]">
                <span className={`demo-line ${i === words.length - 1 ? "text-(--volt)" : ""}`} style={{ "--d": `${i * 120}ms` } as CSSProperties}>{w}</span>
              </span>
            ))}
          </p>
          {content.about && <p className="demo-rise mt-8 max-w-[44ch] text-xl text-(--muted)" style={{ "--d": "450ms" } as CSSProperties}>{content.about}</p>}
          <div className="demo-rise mt-9 flex flex-wrap gap-3" style={{ "--d": "600ms" } as CSSProperties}>
            {cta.href && <a href={cta.href} {...ext} className="rounded-full bg-(--volt) px-8 py-4 text-sm font-extrabold text-(--bg) transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--ink)">Consultanos</a>}
            {maps && <a href={maps} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/25 px-8 py-4 text-sm font-extrabold transition-colors duration-200 hover:border-(--volt) hover:text-(--volt)">Cómo llegar ↗</a>}
          </div>
        </div>
        <Bulb className="demo-float mx-auto h-auto w-full max-w-sm" />
      </section>

      <Marquee className="relative z-10 bg-(--volt) py-4 text-(--bg)">
        {[...(content.services.length ? content.services.map((s) => s.name) : [content.businessName])].map((t) => (
          <span key={t} className="flex items-center">
            <span className={`${display} text-[clamp(1.5rem,3.5vw,3rem)] leading-none`}>{t}</span>
            <Bolt className="mx-7 h-6 w-6" />
          </span>
        ))}
      </Marquee>

      {content.services.length > 0 && (
        <section className={`${pad} relative z-10 py-[clamp(64px,9vw,140px)]`} aria-labelledby="demo-servicios">
          <h2 id="demo-servicios" className={`${display} demo-reveal mb-12 text-[clamp(2.25rem,5.5vw,5rem)] leading-none`}>Lo que <span className="text-(--volt)">resolvemos</span></h2>
          <ul className="relative m-0 list-none p-0">
            <span aria-hidden="true" className="absolute bottom-0 left-[1.1rem] top-0 w-px bg-white/15" />
            {content.services.map((s, i) => (
              <li key={s.name} className="demo-reveal group relative grid grid-cols-[2.25rem_1fr] gap-6 pb-10 last:pb-0">
                <span className="relative z-10 grid h-9 w-9 place-items-center rounded-full border border-(--volt) bg-(--bg) text-xs font-bold text-(--volt) transition-colors duration-300 group-hover:bg-(--volt) group-hover:text-(--bg)">{i + 1}</span>
                <div className="rounded-3xl bg-(--card) p-6 transition-transform duration-300 group-hover:translate-x-2">
                  <h3 className={`${display} text-3xl leading-none`}>{s.name}</h3>
                  {s.description && <p className="mt-3 max-w-[56ch] text-(--muted)">{s.description}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={`${pad} relative z-10 bg-(--volt) py-[clamp(56px,9vw,130px)] text-(--bg)`} aria-labelledby="demo-contacto">
        <h2 id="demo-contacto" className={`${label} mb-6`}>Escribinos o llamanos</h2>
        {tel && <a href={tel} className={`${display} demo-reveal block text-[clamp(2.5rem,9vw,8.5rem)] leading-[0.92] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--bg)`}>{content.phone}</a>}
        <dl className="mt-10 grid gap-8 md:grid-cols-2">
          {content.address && <div><dt className={`${label} opacity-70`}>Local</dt><dd className="mt-2 text-2xl font-bold">{content.address}</dd></div>}
          {content.hours && <div><dt className={`${label} opacity-70`}>Horarios</dt><dd className="mt-2 whitespace-pre-line text-2xl font-bold">{content.hours}</dd></div>}
        </dl>
        <p className="mt-14 text-xs opacity-60">Propuesta de sitio web para {content.businessName}.</p>
      </section>

      {cta.href && (
        <div className="sticky bottom-0 z-30 grid grid-cols-2 bg-(--volt) text-center text-sm font-extrabold text-(--bg) md:hidden">
          <a href={cta.href} {...ext} className="border-r border-black/25 py-4">Consultar</a>
          {maps ? <a href={maps} target="_blank" rel="noopener noreferrer" className="py-4">Cómo llegar</a> : <span className="py-4 opacity-60">Cómo llegar</span>}
        </div>
      )}
    </div>
  );
}
