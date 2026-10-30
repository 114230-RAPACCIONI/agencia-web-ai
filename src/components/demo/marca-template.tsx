import type { CSSProperties } from "react";
import type { DemoContent } from "@/lib/demos/content";
import { telHref } from "@/lib/demos/content";
import { mapsHref } from "./kit/accent";
import { ctaOf } from "./kit/cta";
import { dmSans, dmSerif } from "./kit/fonts";
import { Marquee } from "./kit/marquee";
import { SpinBadge } from "./kit/spin-badge";

const serif = "font-[family-name:var(--font-dmserif)]";
const pad = "px-[clamp(20px,5vw,72px)]";
const label = "text-xs font-bold uppercase tracking-[0.2em]";
const SHAPES = [
  "rounded-full",
  "rounded-t-full",
  "rounded-[2.5rem] rotate-3",
  "[clip-path:polygon(50%_0,61%_35%,98%_35%,68%_57%,79%_91%,50%_70%,21%_91%,32%_57%,2%_35%,39%_35%)]",
];
const TONES = ["var(--tomato)", "var(--butter)", "var(--lilac)", "var(--mint)"];

export function MarcaTemplate({ content }: { content: DemoContent }) {
  const tel = telHref(content.phone);
  const maps = mapsHref(content.address);
  const cta = ctaOf(content);
  const ext = cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const style = { "--cream": "#fff4e4", "--ink": "#1c1411", "--tomato": "#ff5a36", "--butter": "#ffd75e", "--lilac": "#c3b1ff", "--mint": "#9be3c0", "--muted": "#6e5f55" } as CSSProperties;

  return (
    <div style={style} className={`${dmSerif.variable} ${dmSans.variable} font-[family-name:var(--font-dmsans)] relative overflow-hidden bg-(--cream) text-base leading-relaxed text-(--ink)`}>
      <header className={`${pad} relative z-20 flex items-center justify-between py-6`}>
        <span className={`${serif} text-2xl`}>{content.businessName}</span>
        {cta.href && <a href={cta.href} {...ext} className="rounded-full bg-(--ink) px-6 py-2.5 text-sm font-bold text-(--cream) transition-transform duration-200 hover:-translate-y-0.5 max-md:hidden">Escribinos</a>}
      </header>

      <section className={`${pad} relative pb-[clamp(72px,10vw,150px)] pt-[clamp(16px,3vw,48px)] text-center`}>
        {TONES.slice(0, 3).map((t, i) => (
          <span key={i} aria-hidden="true" className={`demo-float absolute -z-0 ${["left-[4%] top-[8%] h-28 w-28 rounded-full md:h-44 md:w-44", "right-[6%] top-[26%] h-24 w-24 rounded-t-full md:h-40 md:w-40", "bottom-[8%] left-[18%] h-20 w-20 rotate-12 rounded-3xl md:h-32 md:w-32"][i]}`} style={{ background: t, "--d": `${i * 900}ms` } as CSSProperties} />
        ))}
        <div className="relative z-10">
          <p className={`${label} demo-rise mb-6`}>{content.tagline || "Marca"}</p>
          <p role="heading" aria-level={1} className={`${serif} mx-auto max-w-[12ch] text-[clamp(3.5rem,13vw,12rem)] leading-[0.88] tracking-[-0.03em]`}>
            <span className="block overflow-hidden pb-[0.1em]"><span className="demo-line">{content.businessName}</span></span>
          </p>
          {content.about && <p className="demo-rise mx-auto mt-8 max-w-[40ch] text-xl text-(--muted)" style={{ "--d": "450ms" } as CSSProperties}>{content.about}</p>}
          <div className="demo-rise mt-9 flex flex-wrap justify-center gap-3" style={{ "--d": "600ms" } as CSSProperties}>
            {cta.href && <a href={cta.href} {...ext} className="rounded-full bg-(--tomato) px-8 py-4 text-sm font-extrabold transition-transform duration-200 hover:-translate-y-0.5 hover:-rotate-2 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--ink)">Pedí el tuyo</a>}
            {maps && <a href={maps} target="_blank" rel="noopener noreferrer" className="rounded-full border-2 border-(--ink) px-8 py-4 text-sm font-extrabold transition-colors duration-200 hover:bg-(--ink) hover:text-(--cream)">Dónde encontrarnos ↗</a>}
          </div>
        </div>
        {tel && (
          <div className="mt-10 flex justify-center md:absolute md:bottom-10 md:right-[clamp(20px,5vw,72px)] md:mt-0">
            <SpinBadge text="Hablemos" href={tel} label={`Llamar: ${content.phone}`} size={150} className="bg-(--butter) text-(--ink)">
              <span className={`${serif} block text-2xl leading-none`}>Llamar</span>
            </SpinBadge>
          </div>
        )}
      </section>

      <Marquee className="border-y-2 border-(--ink) bg-(--butter) py-4">
        {Array.from({ length: 4 }, (_, i) => (
          <span key={i} className="flex items-center">
            <span className={`${serif} text-[clamp(1.75rem,4vw,3.25rem)] italic leading-none`}>{content.businessName}</span>
            <span aria-hidden="true" className="mx-8 h-3 w-3 rotate-45 bg-(--tomato)" />
          </span>
        ))}
      </Marquee>

      <section className={`${pad} py-[clamp(64px,9vw,140px)]`} aria-labelledby="demo-catalogo">
        <div className="demo-reveal mb-12 flex flex-wrap items-end justify-between gap-4">
          <h2 id="demo-catalogo" className={`${serif} text-[clamp(2.5rem,6vw,5.5rem)] leading-none tracking-[-0.02em]`}>Nuestros <em>productos</em></h2>
          <span className={`${label} text-(--muted)`}>Reservado para tu catálogo</span>
        </div>
        <ul className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {(content.services.length ? content.services.slice(0, 4) : Array.from({ length: 4 }, () => ({ name: "Tu producto", description: "" }))).map((s, i) => (
            <li key={`${s.name}-${i}`} className="demo-reveal group">
              <div className="relative grid aspect-square place-items-center overflow-hidden rounded-[2rem] transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-[1.03]" style={{ background: TONES[i % 4] }}>
                <span aria-hidden="true" className={`block h-1/2 w-1/2 bg-(--ink) ${SHAPES[i % 4]}`} />
                <span className="absolute bottom-4 left-4 text-[10px] font-bold uppercase tracking-[0.2em] opacity-70">Tu foto acá</span>
              </div>
              <h3 className={`${serif} mt-4 text-3xl leading-none`}>{s.name}</h3>
              {s.description && <p className="mt-1 text-(--muted)">{s.description}</p>}
            </li>
          ))}
        </ul>
      </section>

      <section className={`${pad} border-t-2 border-(--ink) bg-(--tomato) py-[clamp(56px,9vw,130px)]`} aria-labelledby="demo-contacto">
        <h2 id="demo-contacto" className={`${label} mb-6`}>Dónde comprar</h2>
        {tel && <a href={tel} className={`${serif} demo-reveal block text-[clamp(2.5rem,9vw,8.5rem)] leading-[0.95] tracking-[-0.02em] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--ink)`}>{content.phone}</a>}
        <dl className="mt-10 grid gap-8 md:grid-cols-2">
          {content.address && <div><dt className={`${label} opacity-70`}>Local</dt><dd className="mt-2 text-2xl font-bold">{content.address}</dd></div>}
          {content.hours && <div><dt className={`${label} opacity-70`}>Horarios</dt><dd className="mt-2 whitespace-pre-line text-2xl font-bold">{content.hours}</dd></div>}
        </dl>
        <p className="mt-14 text-xs opacity-70">Propuesta de sitio web para {content.businessName}.</p>
      </section>

      {cta.href && (
        <div className="sticky bottom-0 z-30 grid grid-cols-2 bg-(--ink) text-center text-sm font-extrabold text-(--cream) md:hidden">
          <a href={cta.href} {...ext} className="border-r border-white/20 py-4">Escribinos</a>
          {maps ? <a href={maps} target="_blank" rel="noopener noreferrer" className="py-4">Cómo llegar</a> : <span className="py-4 opacity-60">Cómo llegar</span>}
        </div>
      )}
    </div>
  );
}
