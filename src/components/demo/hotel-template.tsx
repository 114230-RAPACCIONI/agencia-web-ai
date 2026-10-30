import type { CSSProperties } from "react";
import type { DemoContent } from "@/lib/demos/content";
import { telHref } from "@/lib/demos/content";
import { mapsHref } from "./kit/accent";
import { ctaOf } from "./kit/cta";
import { cormorant, jost } from "./kit/fonts";
import { Grain } from "./kit/grain";
import { Slot } from "./kit/slot";

const serif = "font-[family-name:var(--font-cormorant)]";
const pad = "px-[clamp(20px,6vw,96px)]";
const label = "text-[11px] font-medium uppercase tracking-[0.38em]";
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

/** Estrellas fijas: arte decorativo del cielo nocturno. */
const STARS = Array.from({ length: 34 }, (_, i) => ({
  x: (i * 53) % 100,
  y: (i * 29 + 7) % 62,
  r: 0.6 + ((i * 7) % 5) * 0.25,
  d: (i * 311) % 3000,
}));

export function HotelTemplate({ content }: { content: DemoContent }) {
  const tel = telHref(content.phone);
  const maps = mapsHref(content.address);
  const cta = ctaOf(content);
  const ext = cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const style = {
    "--night": "#0b1320",
    "--night-2": "#121d2f",
    "--gold": "#d6bf94",
    "--ivory": "#f3ece0",
    "--muted": "#9aa4b4",
  } as CSSProperties;

  return (
    <div style={style} className={`${cormorant.variable} ${jost.variable} font-[family-name:var(--font-jost)] relative overflow-hidden bg-(--night) text-base leading-relaxed text-(--ivory)`}>
      <Grain opacity={0.05} />

      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden">
        <div aria-hidden="true" className="demo-kenburns absolute inset-0 -z-10" style={{ background: "radial-gradient(120% 80% at 50% 105%, #3b2f4a 0%, #1b2438 38%, #0b1320 75%)" }}>
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
            {STARS.map((s, i) => (
              <circle key={i} cx={s.x} cy={s.y} r={s.r * 0.18} fill="#f3ece0" className="demo-pulse" style={{ animationDelay: `${s.d}ms` }} />
            ))}
          </svg>
          <div className="absolute left-1/2 top-[18%] h-24 w-24 -translate-x-1/2 rounded-full bg-(--gold)/90 blur-[1px] shadow-[0_0_120px_30px_rgba(214,191,148,0.35)]" />
        </div>

        <header className={`${pad} flex items-center justify-between py-7`}>
          <span className={`${label} text-(--gold)`}>{content.tagline || "Hotel"}</span>
          {cta.href && <a href={cta.href} {...ext} className={`${label} border border-(--gold)/60 px-6 py-3 text-(--gold) transition-colors duration-300 hover:bg-(--gold) hover:text-(--night) max-md:hidden`}>Reservar</a>}
        </header>

        <div className={`${pad} flex flex-1 flex-col items-center justify-center pb-24 pt-10 text-center`}>
          <p className={`${label} demo-rise mb-8 text-(--gold)`}>Bienvenidos a</p>
          <p role="heading" aria-level={1} className={`${serif} max-w-[14ch] text-[clamp(3.5rem,11vw,10.5rem)] font-light italic leading-[0.9] tracking-[-0.02em]`}>
            <span className="block overflow-hidden pb-[0.1em]"><span className="demo-line">{content.businessName}</span></span>
          </p>
          {content.about && <p className="demo-rise mt-8 max-w-[40ch] text-lg text-(--muted)" style={{ "--d": "500ms" } as CSSProperties}>{content.about}</p>}
          <div className="demo-rise mt-10 flex flex-wrap justify-center gap-4" style={{ "--d": "650ms" } as CSSProperties}>
            {cta.href && <a href={cta.href} {...ext} className={`${label} bg-(--gold) px-9 py-4 text-(--night) transition-transform duration-300 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--ivory)`}>Consultar disponibilidad</a>}
            {maps && <a href={maps} target="_blank" rel="noopener noreferrer" className={`${label} border border-white/30 px-9 py-4 transition-colors duration-300 hover:border-(--gold) hover:text-(--gold)`}>Cómo llegar ↗</a>}
          </div>
        </div>
        <span aria-hidden="true" className="demo-float absolute bottom-6 left-1/2 h-12 w-px -translate-x-1/2 bg-linear-to-b from-transparent to-(--gold)" />
      </section>

      <section className={`${pad} relative py-[clamp(72px,10vw,160px)]`} aria-label="Habitaciones">
        <div className="demo-reveal mb-14 text-center">
          <p className={`${label} mb-4 text-(--gold)`}>Alojamiento</p>
          <h2 className={`${serif} text-[clamp(2.5rem,6vw,5rem)] font-light italic leading-none`}>Habitaciones</h2>
        </div>
        <div className="grid items-end gap-6 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <figure key={i} className={`demo-reveal group m-0 ${i === 1 ? "md:-translate-y-10" : ""}`}>
              <div className="relative aspect-[3/4] overflow-hidden rounded-t-full border border-(--gold)/40 text-(--gold) transition-colors duration-500 group-hover:border-(--gold)">
                <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-105" style={{ background: i === 1 ? "linear-gradient(180deg,#26324a,#121d2f)" : "linear-gradient(180deg,#1d2740,#0e1726)" }}>
                  <Slot label={`Habitación ${i + 1}`} className="absolute inset-0 opacity-70" />
                </div>
              </div>
              <figcaption className={`${serif} mt-5 text-center text-2xl italic text-(--muted)`}>Tu habitación va acá</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {content.services.length > 0 && (
        <section className={`${pad} border-y border-white/10 bg-(--night-2) py-[clamp(64px,9vw,130px)]`} aria-labelledby="demo-servicios">
          <h2 id="demo-servicios" className={`${label} demo-reveal mb-10 text-center text-(--gold)`}>Servicios</h2>
          <ul className="mx-auto m-0 max-w-4xl list-none p-0">
            {content.services.map((s, i) => (
              <li key={s.name} className="demo-reveal group flex items-baseline gap-6 border-b border-white/15 py-6 transition-colors duration-300 hover:border-(--gold)">
                <span className={`${serif} w-10 text-xl italic text-(--gold)`}>{ROMAN[i] ?? i + 1}</span>
                <span className={`${serif} flex-1 text-[clamp(1.75rem,4vw,3.25rem)] font-light leading-none transition-transform duration-300 group-hover:translate-x-3`}>{s.name}</span>
                {s.description && <span className="hidden max-w-[28ch] text-sm text-(--muted) md:block">{s.description}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={`${pad} py-[clamp(72px,10vw,160px)] text-center`} aria-labelledby="demo-contacto">
        <p id="demo-contacto" className={`${label} mb-8 text-(--gold)`}>Reservas</p>
        {tel && <a href={tel} className={`${serif} block text-[clamp(2.75rem,9vw,8rem)] font-light italic leading-none transition-colors duration-300 hover:text-(--gold) focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--gold)`}>{content.phone}</a>}
        <div className="mx-auto mt-12 grid max-w-3xl gap-8 md:grid-cols-2">
          {content.address && <div><p className={`${label} text-(--muted)`}>Dirección</p><p className={`${serif} mt-2 text-2xl`}>{content.address}</p></div>}
          {content.hours && <div><p className={`${label} text-(--muted)`}>Recepción</p><p className={`${serif} mt-2 whitespace-pre-line text-2xl`}>{content.hours}</p></div>}
        </div>
        <p className="mt-20 text-xs text-(--muted)">Propuesta de sitio web para {content.businessName}.</p>
      </section>

      {cta.href && (
        <div className={`${label} sticky bottom-0 z-30 grid grid-cols-2 bg-(--gold) text-center text-(--night) md:hidden`}>
          <a href={cta.href} {...ext} className="border-r border-black/20 py-4">Reservar</a>
          {maps ? <a href={maps} target="_blank" rel="noopener noreferrer" className="py-4">Cómo llegar</a> : <span className="py-4 opacity-60">Cómo llegar</span>}
        </div>
      )}
    </div>
  );
}
