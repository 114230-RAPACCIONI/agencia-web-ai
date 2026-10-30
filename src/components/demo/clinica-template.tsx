import type { CSSProperties } from "react";
import type { DemoContent } from "@/lib/demos/content";
import { telHref } from "@/lib/demos/content";
import { mapsHref } from "./kit/accent";
import { ctaOf } from "./kit/cta";
import { manrope, newsreader } from "./kit/fonts";

const serif = "font-[family-name:var(--font-newsreader)]";
const pad = "px-[clamp(20px,5vw,72px)]";
const label = "text-xs font-bold uppercase tracking-[0.2em]";

/** Pulso y anillos: decorativo, no representa estudios ni resultados. */
function Pulse({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true" fill="none">
      {[60, 110, 160].map((r, i) => (
        <circle key={r} cx="200" cy="200" r={r} stroke="var(--teal)" strokeOpacity={0.22 - i * 0.05} strokeWidth="1.5" className="demo-float" style={{ "--d": `${i * 700}ms`, transformOrigin: "200px 200px" } as CSSProperties} />
      ))}
      <path
        pathLength={1}
        className="demo-draw"
        d="M20 205 H130 L155 160 L190 262 L225 120 L255 205 H380"
        stroke="var(--teal)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="200" cy="200" r="7" fill="var(--coral)" className="demo-pulse" />
    </svg>
  );
}

export function ClinicaTemplate({ content }: { content: DemoContent }) {
  const tel = telHref(content.phone);
  const maps = mapsHref(content.address);
  const cta = ctaOf(content);
  const ext = cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const style = {
    "--bg": "#f6faf9",
    "--mist": "#e6f1ef",
    "--teal": "#0b6b63",
    "--teal-dark": "#073f3a",
    "--coral": "#ff7a59",
    "--ink": "#10211f",
    "--muted": "#587270",
  } as CSSProperties;
  const spans = ["md:col-span-2 md:row-span-2", "", "", "md:col-span-2", "", ""];

  return (
    <div style={style} className={`${manrope.variable} ${newsreader.variable} font-[family-name:var(--font-manrope)] relative overflow-hidden bg-(--bg) text-base leading-relaxed text-(--ink)`}>
      <div aria-hidden="true" className="demo-float pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-(--mist)" />

      <header className={`${pad} relative z-10 flex items-center justify-between py-5`}>
        <span className="flex items-center gap-3 font-extrabold tracking-[-0.01em]">
          <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-xl bg-(--teal) text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
          </span>
          {content.businessName}
        </span>
        {cta.href && (
          <a href={cta.href} {...ext} className="rounded-full bg-(--teal) px-6 py-2.5 text-sm font-bold text-white transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--coral) max-md:hidden">
            Pedir turno
          </a>
        )}
      </header>

      <section className={`${pad} relative z-10 grid items-center gap-10 pb-[clamp(56px,8vw,120px)] pt-[clamp(16px,3vw,48px)] md:grid-cols-[1.2fr_0.8fr]`}>
        <div>
          <p className={`${label} demo-rise mb-6 inline-flex items-center gap-2 rounded-full bg-(--mist) px-4 py-2 text-(--teal)`}>
            <span className="demo-pulse h-2 w-2 rounded-full bg-(--coral)" aria-hidden="true" />
            {content.tagline || "Centro de salud"}
          </p>
          <p role="heading" aria-level={1} className={`${serif} text-[clamp(2.75rem,7vw,6.25rem)] font-medium leading-[0.98] tracking-[-0.035em]`}>
            <span className="block overflow-hidden pb-[0.08em]"><span className="demo-line">{content.businessName}</span></span>
          </p>
          {content.about && <p className="demo-rise mt-7 max-w-[44ch] text-xl text-(--muted)" style={{ "--d": "400ms" } as CSSProperties}>{content.about}</p>}
          <div className="demo-rise mt-9 flex flex-wrap gap-3" style={{ "--d": "550ms" } as CSSProperties}>
            {cta.href && <a href={cta.href} {...ext} className="rounded-full bg-(--coral) px-8 py-4 text-sm font-extrabold text-(--ink) transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--teal)">Pedir turno</a>}
            {maps && <a href={maps} target="_blank" rel="noopener noreferrer" className="rounded-full border-2 border-(--teal) px-8 py-4 text-sm font-extrabold text-(--teal) transition-colors duration-200 hover:bg-(--teal) hover:text-white">Cómo llegar ↗</a>}
          </div>
        </div>
        <Pulse className="demo-rise mx-auto h-auto w-full max-w-md" />
      </section>

      {content.services.length > 0 && (
        <section className={`${pad} relative z-10 pb-[clamp(56px,8vw,120px)]`} aria-labelledby="demo-servicios">
          <h2 id="demo-servicios" className={`${serif} demo-reveal mb-10 text-[clamp(2rem,4.4vw,3.75rem)] font-medium leading-none tracking-[-0.03em]`}>
            Áreas de <em className="text-(--teal)">atención</em>
          </h2>
          <ul className="m-0 grid list-none auto-rows-[minmax(11rem,auto)] gap-4 p-0 md:grid-cols-4">
            {content.services.slice(0, 6).map((s, i) => (
              <li key={s.name} className={`demo-reveal group relative flex flex-col justify-between overflow-hidden rounded-[2rem] p-7 transition-transform duration-300 hover:-translate-y-1.5 ${spans[i] ?? ""} ${i === 0 ? "bg-(--teal) text-white" : "bg-(--mist)"}`}>
                <span className={`${serif} text-6xl font-light italic leading-none ${i === 0 ? "opacity-40" : "text-(--teal)/40"}`}>{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className={`${serif} text-3xl font-medium leading-tight ${i === 0 ? "md:text-5xl" : ""}`}>{s.name}</h3>
                  {s.description && <p className={`mt-2 max-w-[36ch] ${i === 0 ? "opacity-85" : "text-(--muted)"}`}>{s.description}</p>}
                </div>
                <span aria-hidden="true" className={`absolute right-6 top-6 grid h-10 w-10 place-items-center rounded-full border transition-transform duration-300 group-hover:rotate-45 ${i === 0 ? "border-white/40" : "border-(--teal)/30 text-(--teal)"}`}>↗</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={`${pad} relative z-10 pb-[clamp(56px,8vw,120px)]`} aria-labelledby="demo-contacto">
        <div className="demo-reveal grid gap-10 rounded-[2.5rem] bg-(--teal-dark) p-[clamp(28px,5vw,72px)] text-white md:grid-cols-[1.1fr_0.9fr]">
          <div>
            <h2 id="demo-contacto" className={`${label} mb-5 text-(--coral)`}>Pedí tu turno</h2>
            {tel && <a href={tel} className={`${serif} block whitespace-nowrap text-[clamp(2rem,5.2vw,4.75rem)] font-medium leading-none tracking-[-0.03em] transition-colors duration-200 hover:text-(--coral) focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--coral)`}>{content.phone}</a>}
          </div>
          <dl className="grid gap-6 self-end">
            {content.address && <div><dt className={`${label} opacity-60`}>Dirección</dt><dd className="mt-1 text-xl font-semibold">{content.address}</dd></div>}
            {content.hours && <div><dt className={`${label} opacity-60`}>Horarios</dt><dd className="mt-1 whitespace-pre-line text-xl font-semibold">{content.hours}</dd></div>}
          </dl>
        </div>
        <p className="mt-8 text-center text-xs text-(--muted)">Propuesta de sitio web para {content.businessName}.</p>
      </section>

      {cta.href && (
        <div className="sticky bottom-0 z-30 grid grid-cols-2 bg-(--teal) text-center text-sm font-bold text-white md:hidden">
          <a href={cta.href} {...ext} className="border-r border-white/25 py-4">Pedir turno</a>
          {maps ? <a href={maps} target="_blank" rel="noopener noreferrer" className="py-4">Cómo llegar</a> : <span className="py-4 opacity-60">Cómo llegar</span>}
        </div>
      )}
    </div>
  );
}
