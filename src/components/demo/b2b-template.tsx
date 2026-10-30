import type { CSSProperties } from "react";
import type { DemoContent } from "@/lib/demos/content";
import { telHref } from "@/lib/demos/content";
import { mapsHref } from "./kit/accent";
import { ctaOf } from "./kit/cta";
import { dmSans, syne } from "./kit/fonts";
import { Marquee } from "./kit/marquee";

const display = "font-[family-name:var(--font-syne)] font-extrabold tracking-[-0.04em]";
const pad = "px-[clamp(20px,5vw,72px)]";
const label = "text-xs font-bold uppercase tracking-[0.22em]";
const NEON = "linear-gradient(110deg,#ff3d9a,#7c5cff 55%,#19d3ff)";
const BARS = Array.from({ length: 28 }, (_, i) => i);

/** Ecualizador y haces de luz: decorativo, se mueve solo con transform/opacity. */
function Stage() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="demo-spin absolute -top-1/2 left-1/2 h-[140%] w-[140%] -translate-x-1/2 opacity-40 [animation-duration:40s]" style={{ background: "conic-gradient(from 200deg at 50% 0%, transparent 0 8%, #7c5cff55 10% 12%, transparent 14% 30%, #ff3d9a55 32% 34%, transparent 36% 56%, #19d3ff55 58% 60%, transparent 62%)" }} />
      <div className="absolute inset-x-0 bottom-0 flex h-40 items-end gap-1.5 px-[clamp(20px,5vw,72px)] opacity-60">
        {BARS.map((i) => (
          <span key={i} className="demo-eq h-full flex-1 rounded-t-sm" style={{ background: NEON, "--d": `${(i * 97) % 900}ms`, "--t": `${0.8 + ((i * 37) % 7) / 10}s` } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}

export function B2bTemplate({ content }: { content: DemoContent }) {
  const tel = telHref(content.phone);
  const maps = mapsHref(content.address);
  const cta = ctaOf(content);
  const ext = cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const style = { "--bg": "#07060d", "--card": "#12101d", "--ink": "#f4f1ff", "--muted": "#9a94b8", "--pink": "#ff3d9a", "--cyan": "#19d3ff" } as CSSProperties;
  const words = content.businessName.split(/\s+/);

  return (
    <div style={style} className={`${syne.variable} ${dmSans.variable} font-[family-name:var(--font-dmsans)] relative overflow-hidden bg-(--bg) text-base leading-relaxed text-(--ink)`}>
      <header className={`${pad} relative z-20 flex items-center justify-between py-6`}>
        <span className={`${display} text-xl`}>{content.businessName}</span>
        {cta.href && <a href={cta.href} {...ext} className="rounded-full px-6 py-2.5 text-sm font-bold text-(--bg) transition-transform duration-200 hover:-translate-y-0.5 max-md:hidden" style={{ background: NEON }}>Pedir presupuesto</a>}
      </header>

      <section className={`${pad} relative isolate pb-[clamp(140px,18vw,260px)] pt-[clamp(32px,6vw,96px)]`}>
        <Stage />
        <div className="relative z-10">
          <p className={`${label} demo-rise mb-6 text-(--cyan)`}>{content.tagline || "Producción y servicios"}</p>
          <p role="heading" aria-level={1} className={`${display} text-[clamp(3.25rem,11vw,11rem)] leading-[0.88]`}>
            {words.map((w, i) => (
              <span key={i} className="block overflow-hidden pb-[0.08em]">
                <span className="demo-line bg-clip-text" style={{ "--d": `${i * 120}ms`, backgroundImage: i === words.length - 1 ? NEON : undefined, color: i === words.length - 1 ? "transparent" : undefined } as CSSProperties}>{w}</span>
              </span>
            ))}
          </p>
          {content.about && <p className="demo-rise mt-8 max-w-[48ch] text-xl text-(--muted)" style={{ "--d": "450ms" } as CSSProperties}>{content.about}</p>}
          <div className="demo-rise mt-9 flex flex-wrap gap-3" style={{ "--d": "600ms" } as CSSProperties}>
            {cta.href && <a href={cta.href} {...ext} className="rounded-full px-8 py-4 text-sm font-extrabold text-(--bg) transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--cyan)" style={{ background: NEON }}>Hablemos de tu evento</a>}
            {maps && <a href={maps} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/25 px-8 py-4 text-sm font-extrabold transition-colors duration-200 hover:border-(--cyan) hover:text-(--cyan)">Cómo llegar ↗</a>}
          </div>
        </div>
      </section>

      {content.services.length > 0 && (
        <>
          <Marquee className="relative z-10 border-y border-white/10 py-5">
            {content.services.map((s) => (
              <span key={s.name} className="flex items-center">
                <span className={`${display} text-[clamp(1.75rem,4vw,3.5rem)] leading-none text-transparent [-webkit-text-stroke:1.2px_var(--ink)]`}>{s.name}</span>
                <span aria-hidden="true" className="mx-8 h-2.5 w-2.5 rounded-full" style={{ background: NEON }} />
              </span>
            ))}
          </Marquee>
          <section className={`${pad} relative z-10 py-[clamp(64px,9vw,140px)]`} aria-labelledby="demo-servicios">
            <h2 id="demo-servicios" className={`${display} demo-reveal mb-10 text-[clamp(2.25rem,5.5vw,5rem)] leading-none`}>Qué <span className="bg-clip-text text-transparent" style={{ backgroundImage: NEON }}>ofrecemos</span></h2>
            <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
              {content.services.map((s, i) => (
                <li key={s.name} className="demo-reveal group relative overflow-hidden rounded-3xl bg-(--card) p-7 transition-transform duration-300 hover:-translate-y-1.5">
                  <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px opacity-60 transition-opacity duration-300 group-hover:opacity-100" style={{ background: NEON }} />
                  <span className={`${display} block text-5xl leading-none text-white/15 transition-colors duration-300 group-hover:text-(--pink)`}>{String(i + 1).padStart(2, "0")}</span>
                  <h3 className={`${display} mt-10 text-2xl leading-tight`}>{s.name}</h3>
                  {s.description && <p className="mt-2 text-(--muted)">{s.description}</p>}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <section className={`${pad} relative z-10 pb-[clamp(64px,9vw,140px)]`} aria-labelledby="demo-contacto">
        <div className="demo-reveal relative overflow-hidden rounded-[2.5rem] p-[clamp(28px,5vw,80px)]" style={{ background: NEON }}>
          <h2 id="demo-contacto" className={`${label} mb-5 text-(--bg)`}>Armemos tu próximo evento</h2>
          {tel && <a href={tel} className={`${display} block text-[clamp(2.25rem,8vw,7rem)] leading-[0.95] text-(--bg) focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--bg)`}>{content.phone}</a>}
          <dl className="mt-8 grid gap-6 text-(--bg) md:grid-cols-2">
            {content.address && <div><dt className={`${label} opacity-70`}>Dirección</dt><dd className="mt-1 text-xl font-bold">{content.address}</dd></div>}
            {content.hours && <div><dt className={`${label} opacity-70`}>Horarios</dt><dd className="mt-1 whitespace-pre-line text-xl font-bold">{content.hours}</dd></div>}
          </dl>
        </div>
        <p className="mt-8 text-center text-xs text-(--muted)">Propuesta de sitio web para {content.businessName}.</p>
      </section>

      {cta.href && (
        <div className="sticky bottom-0 z-30 grid grid-cols-2 text-center text-sm font-extrabold text-(--bg) md:hidden" style={{ background: NEON }}>
          <a href={cta.href} {...ext} className="border-r border-black/25 py-4">Contactar</a>
          {maps ? <a href={maps} target="_blank" rel="noopener noreferrer" className="py-4">Cómo llegar</a> : <span className="py-4 opacity-60">Cómo llegar</span>}
        </div>
      )}
    </div>
  );
}
