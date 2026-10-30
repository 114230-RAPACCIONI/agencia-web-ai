import type { CSSProperties } from "react";
import Image from "next/image";
import type { DemoContent } from "@/lib/demos/content";
import { telHref } from "@/lib/demos/content";
import { fitVw, mapsHref, splitLines } from "./kit/accent";
import { ctaOf } from "./kit/cta";
import { jost } from "./kit/fonts";
import { Frame, OpenNow, type Slide } from "./cafeteria-live";

const IMG = "/demo-assets/cafe";
const display =
  "font-[family-name:var(--font-jost)] font-bold uppercase leading-[0.9] tracking-[-0.03em]";
const pad = "px-[clamp(20px,5vw,72px)]";
const btn =
  "inline-flex h-14 items-center justify-center rounded-full px-8 text-(length:--step-body) font-medium transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--accent)";

const SLIDES: Slide[] = [
  { src: `${IMG}/latte-art-4.jpg`, alt: "Capuchino con dibujo en la espuma, sostenido con una mano", caption: "Foto de referencia: capuchino con arte en la espuma", focus: "52% 45%" },
  { src: `${IMG}/coffee-cup-on-modern-table.jpg`, alt: "Taza de cerámica con café con leche sobre una mesa blanca", caption: "Foto de referencia: café con leche en taza de cerámica", focus: "50% 38%" },
  { src: `${IMG}/latte-art-3.jpg`, alt: "Leche cayendo sobre una taza para dibujar la espuma", caption: "Foto de referencia: el momento de la espuma", focus: "50% 45%" },
  { src: `${IMG}/croissants-au-beurre-18953292873.jpg`, alt: "Pila de medialunas doradas", caption: "Foto de referencia: pastelería de la mañana", focus: "55% 45%" },
];

const BULLETS = [
  { src: `${IMG}/latte-art-4.jpg`, pos: "52% 45%" },
  { src: `${IMG}/croissants-au-beurre-18953292873.jpg`, pos: "55% 45%" },
  { src: `${IMG}/espresso-coffee-01.jpg`, pos: "54% 48%" },
  { src: `${IMG}/coffee-cup-on-modern-table.jpg`, pos: "50% 38%" },
  { src: `${IMG}/latte-art-3.jpg`, pos: "50% 45%" },
];

const BLOCKS = [
  { bg: "var(--accent)", ink: "var(--accent-ink)", h: 100 },
  { bg: "var(--field-1)", ink: "var(--ink)", h: 74 },
  { bg: "var(--field-2)", ink: "var(--ink)", h: 88 },
  { bg: "var(--ink)", ink: "var(--bg)", h: 64 },
  { bg: "var(--field-1)", ink: "var(--ink)", h: 94 },
  { bg: "var(--accent)", ink: "var(--accent-ink)", h: 70 },
  { bg: "var(--field-2)", ink: "var(--ink)", h: 82 },
];

/** Primera oración (hasta ~150 caracteres) para la bajada del hero. */
function lead(c: DemoContent): string {
  const src = c.about || c.tagline;
  const first = src.split(/(?<=[.!?])\s/)[0] ?? src;
  return first.length > 150 ? `${first.slice(0, 147).trimEnd()}…` : first;
}

export function CafeteriaTemplate({ content }: { content: DemoContent }) {
  const tel = telHref(content.phone);
  const maps = mapsHref(content.address);
  const cta = ctaOf(content);
  const lines = splitLines(content.businessName);
  const letters = [...content.businessName.replace(/\s+/g, " ").trim()].slice(0, 16);
  const solid = letters.filter((ch) => ch !== " ").length;
  const style = {
    "--bg": "#f8f8f8",
    "--ink": "#0a0a0a",
    "--muted": "#5f5f5f",
    "--accent": "#1f6b3a",
    "--accent-ink": "#ffffff",
    "--field-1": "#c3edce",
    "--field-2": "#f8c7c9",
    "--step-small": "clamp(0.8125rem, 0.79rem + 0.1vw, 0.875rem)",
    "--step-body": "clamp(1.0625rem, 1rem + 0.25vw, 1.1875rem)",
    "--step-lead": "clamp(1.25rem, 1.1rem + 0.7vw, 1.625rem)",
    "--step-head": "clamp(2rem, 1.3rem + 3.2vw, 4rem)",
    "--fs-h": `${fitVw(lines, 11, 50)}vw`,
  } as CSSProperties;
  const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

  return (
    <div
      style={style}
      className={`${jost.variable} relative overflow-hidden bg-(--bg) font-[family-name:var(--font-jost)] text-(length:--step-body) leading-[1.5] text-(--ink)`}
    >
      <header className={`${pad} relative z-20 flex h-20 items-center justify-between`}>
        <span className={`${display} text-2xl`}>{content.businessName}</span>
        {cta.href && (
          <a
            href={cta.href}
            {...(cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className={`${btn} h-12 bg-(--accent) text-(--accent-ink) max-md:hidden`}
          >
            {cta.label}
          </a>
        )}
      </header>

      <section className={`${pad} relative flex min-h-[min(46rem,calc(100svh-5rem))] items-center pb-[84vw] pt-8 md:pb-16`}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[22vw] -right-[34vw] aspect-square w-[124vw] rounded-full bg-(--field-1) md:bottom-auto md:-right-[16vw] md:top-1/2 md:w-[min(max(104svh,58vw),88vw)] md:-translate-y-1/2"
        >
          <div className="demo-float absolute inset-[13%] overflow-hidden rounded-full">
            <Image
              src={`${IMG}/espresso-coffee-01.jpg`}
              alt=""
              width={1100}
              height={1100}
              priority
              sizes="(min-width: 768px) 50vw, 90vw"
              style={{ objectPosition: "54% 48%" }}
              className="demo-kenburns h-full w-full object-cover"
            />
          </div>
        </div>

        <div className="relative z-10 max-w-[56rem]">
          <h1
            className={`${display} text-[length:var(--fs-h)] max-md:text-[clamp(3rem,17vw,5.5rem)]`}
          >
            {lines.map((l, i) => (
              <span key={i} className="-mt-[0.2em] block overflow-hidden pb-[0.05em] pt-[0.2em]">
                <span className="demo-line" style={d(i * 110)}>
                  {l}
                </span>
              </span>
            ))}
          </h1>
          {lead(content) && (
            <p className="demo-rise mt-8 max-w-[34ch] text-(length:--step-lead) leading-snug" style={d(450)}>
              {lead(content)}
            </p>
          )}
          <div className="demo-rise mt-9 flex flex-wrap gap-4" style={d(600)}>
            {cta.href && (
              <a
                href={cta.href}
                {...(cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className={`${btn} bg-(--accent) text-(--accent-ink)`}
              >
                {cta.label}
              </a>
            )}
            {maps && (
              <a
                href={maps}
                target="_blank"
                rel="noopener noreferrer"
                className={`${btn} bg-(--field-2)`}
              >
                Cómo llegar
              </a>
            )}
          </div>
          {content.hours && (
            <div className="demo-rise mt-10" style={d(750)}>
              <OpenNow hours={content.hours} />
            </div>
          )}
        </div>
      </section>

      <section
        className={`${pad} py-[clamp(72px,10vw,140px)]`}
        aria-labelledby="demo-galeria"
      >
        <div className="demo-reveal grid items-center gap-12 md:grid-cols-[1fr_auto] md:gap-24">
          <div>
            <h2 id="demo-galeria" className={`${display} text-(length:--step-head)`}>
              Una taza
              <br />a la vez
            </h2>
            <p className="mt-6 max-w-[36ch] text-(--muted)">
              Fotos de referencia del rubro, para mostrar el clima. Las del local se suman cuando las tengamos.
            </p>
          </div>
          <Frame slides={SLIDES} />
        </div>
      </section>

      {content.services.length > 0 && (
        <section
          className={`${pad} bg-(--field-1) py-[clamp(72px,10vw,140px)]`}
          aria-labelledby="demo-carta"
        >
          <div className="demo-reveal mb-12 flex items-baseline justify-between gap-6">
            <h2 id="demo-carta" className={`${display} text-(length:--step-head)`}>
              Para pedir
            </h2>
            <p className="text-(length:--step-body)">{content.services.length} opciones</p>
          </div>
          <ul className="m-0 grid list-none gap-x-16 gap-y-9 p-0 md:grid-cols-2 [&:hover>li:not(:hover)]:opacity-45">
            {content.services.map((s, i) => {
              const b = BULLETS[i % BULLETS.length];
              return (
                <li
                  key={s.name}
                  className="demo-reveal group flex items-start gap-5 transition-opacity duration-[240ms]"
                >
                  <Image
                    src={b.src}
                    alt=""
                    width={128}
                    height={128}
                    style={{ objectPosition: b.pos }}
                    className="h-[52px] w-[52px] shrink-0 rounded-full object-cover transition-transform duration-[240ms] group-hover:scale-110 md:h-16 md:w-16"
                  />
                  <div>
                    <h3 className="text-(length:--step-lead) font-bold leading-tight">{s.name}</h3>
                    {s.description && <p className="mt-1 max-w-[38ch] text-(--muted)">{s.description}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-12 max-w-[52ch] text-(--muted)">
            Carta de ejemplo del rubro. El local confirma qué sirve antes de publicar.
          </p>
        </section>
      )}

      <section className="px-5 py-[clamp(56px,8vw,112px)] md:px-5" aria-labelledby="demo-lugar">
        <div className="demo-reveal relative grid min-h-[min(110svh,52rem)] gap-12 overflow-hidden bg-(--accent) p-[clamp(24px,4vw,56px)] text-(--bg) md:grid-cols-[1.1fr_0.9fr]">
          <div className="flex flex-col justify-between gap-12">
            <h2 id="demo-lugar" className={`${display} max-w-[16ch] text-(length:--step-head)`}>
              {content.tagline || "Pasá por el café"}
            </h2>
            <div className="-mb-[clamp(24px,4vw,56px)] aspect-square w-[min(78vw,34rem)] self-start overflow-hidden rounded-full max-md:self-center">
              <video
                className="h-full w-full object-cover object-[50%_78%]"
                src={`${IMG}/a-cup-of-kenyan-coffee.webm`}
                poster={`${IMG}/a-cup-of-kenyan-coffee-poster.jpg`}
                autoPlay
                muted
                loop
                playsInline
                aria-label="Una taza de café con espuma sobre una mesa de mosaico"
              />
            </div>
          </div>
          <div className="grid content-start gap-10 md:pt-6">
            {content.address && (
              <div>
                <h3 className="text-(length:--step-lead) font-bold">Dónde</h3>
                <p className="mt-2 max-w-[28ch]">{content.address}</p>
              </div>
            )}
            {content.hours && (
              <div>
                <h3 className="text-(length:--step-lead) font-bold">Cuándo</h3>
                <p className="mt-2 max-w-[34ch] whitespace-pre-line">{content.hours}</p>
              </div>
            )}
            {cta.href && (
              <a
                href={cta.href}
                {...(cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className={`${btn} w-fit bg-(--field-1) text-(--ink)`}
              >
                {cta.label}
              </a>
            )}
          </div>
        </div>
      </section>

      <section className={`${pad} py-[clamp(72px,10vw,140px)]`} aria-labelledby="demo-contacto">
        <div
          className="demo-reveal relative mx-auto grid max-w-[76rem] bg-(--field-2) md:grid-cols-[46fr_54fr]"
          style={{
            WebkitMask:
              "radial-gradient(circle 14px at 46% 0, #0000 97%, #000) top/100% 51% no-repeat, radial-gradient(circle 14px at 46% 100%, #0000 97%, #000) bottom/100% 51% no-repeat",
            mask: "radial-gradient(circle 14px at 46% 0, #0000 97%, #000) top/100% 51% no-repeat, radial-gradient(circle 14px at 46% 100%, #0000 97%, #000) bottom/100% 51% no-repeat",
          }}
        >
          <div className="flex flex-col justify-between gap-10 p-[clamp(24px,4vw,48px)] md:min-h-[26rem]">
            <h2 id="demo-contacto" className={`${display} max-w-[10ch] text-[clamp(1.75rem,3vw,2.75rem)]`}>
              Pasá o escribinos
            </h2>
            <p className="max-w-[26ch]">Dirección, teléfono y horarios, todo acá.</p>
          </div>
          <div className="grid content-center gap-3 border-t-[5px] border-dotted border-(--bg) p-[clamp(24px,4vw,48px)] md:border-l-[5px] md:border-t-0">
            {cta.href && (
              <a
                href={cta.href}
                {...(cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="flex h-14 items-center justify-center rounded-full bg-(--ink) text-(length:--step-body) font-medium text-(--bg) transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--accent)"
              >
                {cta.label}
                {content.phone ? `, ${content.phone}` : ""}
              </a>
            )}
            {maps && (
              <a
                href={maps}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-14 items-center justify-center rounded-full bg-(--bg) text-(length:--step-body) font-medium transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--accent)"
              >
                {content.address || "Cómo llegar"}
              </a>
            )}
          </div>
        </div>
      </section>

      <footer className={`${pad} pb-8 pt-[clamp(32px,6vw,72px)]`}>
        <div
          aria-hidden="true"
          className="demo-reveal flex h-[min(34svh,20rem)] items-end gap-1"
        >
          {letters.map((ch, i) => {
            if (ch === " ") return <span key={i} className="w-[2vw] shrink-0" />;
            const b = BLOCKS[i % BLOCKS.length];
            return (
              <span
                key={i}
                className={`${display} flex items-end justify-center pb-[0.04em] leading-none`}
                style={{
                  height: `${b.h}%`,
                  background: b.bg,
                  color: b.ink,
                  flex: "1 1 0",
                  fontSize: `min(${Math.min(15, 78 / (solid * 0.85))}vw, 12rem)`,
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>
        <div className="mt-14 grid gap-10 md:grid-cols-12">
          <div className="grid content-start gap-2 md:col-span-8">
            {maps && (
              <a href={maps} target="_blank" rel="noopener noreferrer" className="w-fit underline-offset-4 hover:underline">
                Cómo llegar
              </a>
            )}
            {tel && (
              <a href={tel} className="w-fit underline-offset-4 hover:underline">
                Llamar
              </a>
            )}
          </div>
          <div className="grid content-start gap-2 md:col-span-4">
            {content.address && <p>{content.address}</p>}
            {content.phone && <p>{content.phone}</p>}
          </div>
        </div>
        <p className="mt-10 max-w-[78ch] text-(length:--step-small) leading-relaxed text-(--muted)">
          Fotos y video de referencia, con licencia abierta, vía Wikimedia Commons: “Espresso Coffee 01” de Jubair1985
          (CC0); “Latte art 4” y “Latte art 3” de Kim Sanso (CC0); “Coffee Cup on Modern Table” de Genaro35 (CC0);
          “Croissants au beurre” de Herry Wibisono (CC0); “A cup of Kenyan Coffee” de Queen Asali (CC BY-SA 4.0).
          No son fotos de {content.businessName}.
        </p>
        <p className="mt-4 text-(length:--step-small) text-(--muted)">
          Propuesta de sitio web para {content.businessName}.
        </p>
      </footer>
    </div>
  );
}
