import type { CSSProperties } from "react";
import type { DemoContent } from "@/lib/demos/content";
import { telHref } from "@/lib/demos/content";
import { mapsHref } from "./kit/accent";
import { ctaOf } from "./kit/cta";
import { dmSans, fraunces } from "./kit/fonts";
import { Marquee } from "./kit/marquee";
import { Slot } from "./kit/slot";

const serif = "font-[family-name:var(--font-fraunces)]";
const sans = "font-[family-name:var(--font-dmsans)]";
const pad = "px-[clamp(20px,5vw,72px)]";
const label = "text-xs font-semibold uppercase tracking-[0.22em]";

/** Casa en trazo: decorativa, no representa una propiedad real. */
function House({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 220" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
      <path pathLength={1} className="demo-draw" d="M20 200 H280" />
      <path pathLength={1} className="demo-draw" style={{ "--d": "300ms" } as CSSProperties} d="M50 200 V100 L150 30 L250 100 V200" />
      <path pathLength={1} className="demo-draw" style={{ "--d": "800ms" } as CSSProperties} d="M120 200 V140 H180 V200 M70 110 h40 v34 h-40Z M190 110 h40 v34 h-40Z" />
      <path pathLength={1} className="demo-draw" style={{ "--d": "1300ms" } as CSSProperties} d="M210 60 V30 H232 V80" />
    </svg>
  );
}

export function InmobiliariaTemplate({ content }: { content: DemoContent }) {
  const tel = telHref(content.phone);
  const maps = mapsHref(content.address);
  const cta = ctaOf(content);
  const ext = cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const style = {
    "--cream": "#f4eee3",
    "--forest": "#16342a",
    "--brass": "#b98a55",
    "--ink": "#1b1b18",
    "--muted": "#6a675d",
  } as CSSProperties;
  const parts = content.businessName.split(/\s+/);
  const last = parts.pop() ?? "";
  const head = parts.join(" ");

  return (
    <div style={style} className={`${fraunces.variable} ${dmSans.variable} ${sans} relative overflow-hidden bg-(--cream) text-base leading-relaxed text-(--ink)`}>
      <header className={`${pad} sticky top-0 z-30 flex items-center justify-between bg-(--cream)/85 py-4 backdrop-blur`}>
        <span className={`${serif} text-xl font-semibold tracking-[-0.01em]`}>{content.businessName}</span>
        {cta.href && (
          <a href={cta.href} {...ext} className="rounded-full bg-(--forest) px-6 py-2.5 text-sm font-semibold text-(--cream) transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--brass) max-md:hidden">
            Consultanos
          </a>
        )}
      </header>

      <section className={`${pad} relative grid items-center gap-10 pb-[clamp(72px,9vw,140px)] pt-[clamp(24px,4vw,64px)] md:grid-cols-[1.15fr_0.85fr]`}>
        <div>
          <p className={`${label} demo-rise mb-6 flex items-center gap-3 text-(--brass)`}>
            <span className="demo-grow h-px w-12 bg-(--brass)" aria-hidden="true" />
            {content.tagline || "Inmobiliaria"}
          </p>
          <p role="heading" aria-level={1} className={`${serif} text-[clamp(3rem,8.6vw,8rem)] font-light leading-[0.92] tracking-[-0.035em]`}>
            {head && (
              <span className="block overflow-hidden pb-[0.08em]">
                <span className="demo-line">{head}</span>
              </span>
            )}
            <span className="block overflow-hidden pb-[0.08em]">
              <span className="demo-line italic text-(--brass)" style={{ "--d": "130ms" } as CSSProperties}>{last}</span>
            </span>
          </p>
          {content.about && (
            <p className="demo-rise mt-8 max-w-[42ch] text-xl text-(--muted)" style={{ "--d": "450ms" } as CSSProperties}>{content.about}</p>
          )}
        </div>
        <div className="demo-rise relative mx-auto w-full max-w-md" style={{ "--d": "250ms" } as CSSProperties}>
          <div className="demo-float relative aspect-[4/5] overflow-hidden rounded-t-full bg-(--forest) text-(--cream)">
            <Slot label="Tu mejor propiedad" className="absolute inset-0" />
            <House className="absolute inset-x-8 bottom-16 h-auto w-[calc(100%-4rem)] text-(--brass)" />
          </div>
        </div>

        <div className="demo-rise z-10 md:col-span-2 md:-mb-24" style={{ "--d": "650ms" } as CSSProperties}>
          <div className="flex flex-wrap items-center gap-3 rounded-[2rem] bg-(--forest) p-4 text-(--cream) shadow-[0_30px_60px_-30px_rgba(22,52,42,0.7)] md:rounded-full md:p-3 md:pl-8">
            <span className={`${label} mr-2 hidden opacity-70 md:block`}>¿Qué buscás?</span>
            {["Comprar", "Alquilar", "Vender", "Tasar"].map((o) => (
              <a key={o} href={cta.href ?? undefined} {...ext} className="rounded-full border border-white/25 px-5 py-2.5 text-sm font-medium transition-colors duration-200 hover:border-(--brass) hover:bg-(--brass) hover:text-(--ink)">
                {o}
              </a>
            ))}
            {tel && (
              <a href={tel} className="ml-auto rounded-full bg-(--cream) px-6 py-2.5 text-sm font-bold text-(--forest) transition-transform duration-200 hover:-translate-y-0.5">
                {content.phone}
              </a>
            )}
          </div>
        </div>
      </section>

      <Marquee className="mt-[clamp(0px,7vw,110px)] border-y border-(--ink)/15 py-4">
        {[content.tagline || "Inmobiliaria", content.address || content.businessName].map((t, i) => (
          <span key={i} className="flex items-center">
            <span className={`${serif} text-[clamp(1.75rem,3.6vw,3rem)] font-light italic`}>{t}</span>
            <span aria-hidden="true" className="mx-8 h-2 w-2 rotate-45 bg-(--brass)" />
          </span>
        ))}
      </Marquee>

      {content.services.length > 0 && (
        <section className={`${pad} py-[clamp(64px,9vw,140px)]`} aria-labelledby="demo-servicios">
          <h2 id="demo-servicios" className={`${serif} demo-reveal mb-10 text-[clamp(2.25rem,5vw,4.25rem)] font-light leading-none tracking-[-0.03em]`}>
            Cómo te <em className="text-(--brass)">acompañamos</em>
          </h2>
          <ul className="m-0 flex list-none flex-col gap-3 p-0 md:h-[28rem] md:flex-row">
            {content.services.slice(0, 5).map((s, i) => (
              <li key={s.name} className="group relative min-h-28 flex-1 overflow-hidden rounded-3xl bg-(--forest) text-(--cream) transition-[flex-grow] duration-500 ease-out hover:flex-[3.2] md:min-h-0" style={{ backgroundColor: i % 2 ? "#23483a" : undefined }}>
                <Slot label="Tu foto acá" className="absolute inset-0 text-(--brass) opacity-60 transition-opacity duration-500 group-hover:opacity-100" />
                <span className={`${serif} absolute right-5 top-4 text-5xl font-light italic opacity-40`}>{String(i + 1).padStart(2, "0")}</span>
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <h3 className={`${serif} text-3xl font-light leading-none md:text-4xl`}>{s.name}</h3>
                  {s.description && <p className="mt-2 max-w-[32ch] text-sm opacity-0 transition-opacity duration-300 group-hover:opacity-90">{s.description}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={`${pad} pb-[clamp(64px,9vw,140px)]`} aria-label="Propiedades destacadas">
        <div className="demo-reveal mb-8 flex items-end justify-between">
          <h2 className={`${serif} text-[clamp(2rem,4.4vw,3.5rem)] font-light leading-none tracking-[-0.03em]`}>Propiedades <em className="text-(--brass)">destacadas</em></h2>
          <span className={`${label} text-(--muted)`}>Reservado para tu cartera</span>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <article key={i} className="demo-reveal group overflow-hidden rounded-3xl bg-white/60 p-3 transition-transform duration-300 hover:-translate-y-2">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-(--cream) text-(--forest)">
                <Slot label={`Propiedad ${i + 1}`} className="absolute inset-0 opacity-70" />
                <House className="absolute inset-6 h-auto w-[calc(100%-3rem)] opacity-70 transition-opacity duration-300 group-hover:opacity-100" />
              </div>
              <p className={`${serif} mt-4 px-2 text-xl italic text-(--muted)`}>Tu propiedad va acá</p>
            </article>
          ))}
        </div>
      </section>

      <section className={`${pad} bg-(--forest) py-[clamp(64px,9vw,140px)] text-(--cream)`} aria-labelledby="demo-contacto">
        <h2 id="demo-contacto" className={`${label} mb-6 text-(--brass)`}>Visitanos</h2>
        {tel && (
          <a href={tel} className={`${serif} block text-[clamp(2.75rem,9vw,8rem)] font-light leading-[0.95] tracking-[-0.03em] transition-colors duration-200 hover:text-(--brass) focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--brass)`}>
            {content.phone}
          </a>
        )}
        <dl className="mt-10 grid gap-8 md:grid-cols-2">
          {content.address && (<div><dt className={`${label} opacity-60`}>Oficina</dt><dd className="mt-2 text-2xl">{content.address}</dd>{maps && <a href={maps} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block rounded-full border border-white/30 px-6 py-2.5 text-sm font-semibold transition-colors duration-200 hover:bg-(--brass) hover:text-(--ink)">Cómo llegar ↗</a>}</div>)}
          {content.hours && (<div><dt className={`${label} opacity-60`}>Horarios</dt><dd className="mt-2 whitespace-pre-line text-2xl">{content.hours}</dd></div>)}
        </dl>
        <p className="mt-16 text-xs opacity-50">Propuesta de sitio web para {content.businessName}.</p>
      </section>

      {cta.href && (
        <div className="sticky bottom-0 z-30 grid grid-cols-2 bg-(--forest) text-center text-sm font-semibold text-(--cream) md:hidden">
          <a href={cta.href} {...ext} className="border-r border-white/20 py-4">Consultanos</a>
          {maps ? <a href={maps} target="_blank" rel="noopener noreferrer" className="py-4">Cómo llegar</a> : <span className="py-4 opacity-60">Cómo llegar</span>}
        </div>
      )}
    </div>
  );
}
