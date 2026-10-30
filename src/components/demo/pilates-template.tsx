import type { CSSProperties } from "react";
import Image from "next/image";
import type { DemoContent } from "@/lib/demos/content";
import { telHref } from "@/lib/demos/content";
import { mapsHref } from "./kit/accent";
import { ctaOf } from "./kit/cta";
import { albertSans, imbue } from "./kit/fonts";
import { Breath } from "./pilates-live";

const IMG = "/demo-assets/pilates";
const display =
  "font-[family-name:var(--font-imbue)] font-semibold uppercase leading-[0.95] tracking-[-0.03em]";
const pad = "px-[clamp(20px,5vw,72px)]";
const btn =
  "inline-flex h-14 items-center justify-center rounded-full px-8 text-(length:--step-body) font-medium transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--accent)";

/** Primera parte de la dirección ("José de San Martín 252, Rosario" → "José de San Martín 252"). */
function street(address: string): string {
  return address.split(",")[0]?.trim() ?? "";
}

export function PilatesTemplate({ content }: { content: DemoContent }) {
  const cta = ctaOf(content);
  const maps = mapsHref(content.address);
  const tel = telHref(content.phone);
  const where = street(content.address);
  const style = {
    "--bg": "#f7f9fa",
    "--surface": "#ecf0f2",
    "--field": "#d6e4e8",
    "--ink": "#1f3038",
    "--muted": "#4f5e65",
    "--accent": "#0d7480",
    "--accent-ink": "#ffffff",
    "--step-small": "clamp(0.8125rem, 0.79rem + 0.1vw, 0.875rem)",
    "--step-body": "clamp(1.0625rem, 1rem + 0.25vw, 1.1875rem)",
    "--step-lead": "clamp(1.25rem, 1.1rem + 0.7vw, 1.625rem)",
    "--step-head": "clamp(2rem, 1.3rem + 3.2vw, 4rem)",
  } as CSSProperties;
  const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
  const frame = "mx-[0.08em] inline-block h-[0.74em] w-[1.9em] translate-y-[0.02em] overflow-hidden rounded-full bg-(--field) align-baseline";

  return (
    <div
      style={style}
      className={`${imbue.variable} ${albertSans.variable} relative overflow-hidden bg-(--bg) font-[family-name:var(--font-albert)] text-(length:--step-body) leading-[1.55] text-(--ink)`}
    >
      <header className={`${pad} flex h-20 items-center justify-between`}>
        <span className="text-(length:--step-lead) font-medium">{content.businessName}</span>
        {maps && (
          <a href={maps} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
            Cómo llegar
          </a>
        )}
      </header>

      <section className={`${pad} flex min-h-[min(46rem,calc(100svh-5rem))] flex-col justify-center gap-10 pb-16 pt-10`}>
        <h1 className={`${display} text-[clamp(3.25rem,15vw,15rem)]`}>
          <span className="block overflow-hidden pb-[0.05em] pt-[0.15em] -mt-[0.15em]">
            <span className="demo-line">Mové el cuerpo</span>
          </span>
          <span className="block overflow-hidden pb-[0.05em]">
            <span className="demo-line" style={d(120)}>
              con
              <span aria-hidden="true" className={frame}>
                <video
                  className="h-full w-full object-cover"
                  poster={`${IMG}/loop-poster.jpg`}
                  autoPlay
                  muted
                  loop
                  playsInline
                >
                  <source src={`${IMG}/loop.webm`} type="video/webm" />
                  <source src={`${IMG}/loop.mp4`} type="video/mp4" />
                </video>
              </span>
              calma
            </span>
          </span>
        </h1>
        <div className="demo-rise grid items-start gap-8 md:grid-cols-[minmax(0,34ch)_auto] md:gap-24" style={d(450)}>
          <p className="text-(length:--step-lead) leading-snug">
            {content.tagline || content.about || content.businessName}
            {where ? `. ${where}.` : ""}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {cta.href && (
              <a
                href={cta.href}
                {...(cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className={`${btn} bg-(--accent) text-(--accent-ink)`}
              >
                {cta.label}
              </a>
            )}
            <Breath />
          </div>
        </div>
      </section>

      <section className={`${pad} py-[clamp(96px,12vw,200px)]`} aria-labelledby="demo-estudio">
        <div className="demo-reveal grid items-center gap-12 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-6">
            <h2 id="demo-estudio" className={`${display} max-w-[14ch] text-(length:--step-head)`}>
              {where ? `Pilates en ${where}` : "Pilates, con atención"}
            </h2>
            {content.about && <p className="mt-8 max-w-[44ch] text-(--muted)">{content.about}</p>}
            {content.hours && <p className="mt-6 max-w-[44ch] whitespace-pre-line">{content.hours}</p>}
          </div>
          <div className="md:col-span-5 md:col-start-8">
            <div className="aspect-[4/5] overflow-hidden rounded-[2rem]">
              <Image
                src={`${IMG}/pilates-reformer2.jpg`}
                alt="Un reformer de pilates con almohadilla negra y resortes, en una sala con piso de madera"
                width={1080}
                height={1108}
                sizes="(min-width: 768px) 40vw, 90vw"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {content.services.length > 0 && (
        <section className="bg-(--surface) py-[clamp(96px,12vw,200px)]" aria-labelledby="demo-clases">
          <div className={`${pad} demo-reveal grid gap-12 md:grid-cols-12 md:gap-8`}>
            <h2 id="demo-clases" className={`${display} max-w-[10ch] text-(length:--step-head) md:col-span-5`}>
              Qué se entrena
            </h2>
            <div className="md:col-span-7">
              <ul className="m-0 grid list-none gap-3 p-0 [&:hover>li:not(:hover)]:opacity-50">
                {content.services.map((s) => (
                  <li
                    key={s.name}
                    className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 rounded-[1.25rem] bg-(--bg) px-7 py-6 transition-opacity duration-[240ms]"
                  >
                    <h3 className="text-(length:--step-lead) font-medium leading-tight">{s.name}</h3>
                    {s.description && <p className="max-w-[34ch] text-(--muted)">{s.description}</p>}
                  </li>
                ))}
              </ul>
              <p className="mt-8 max-w-[48ch] text-(--muted)">
                Lista de ejemplo del rubro. El estudio confirma qué ofrece antes de publicar.
              </p>
            </div>
          </div>
        </section>
      )}

      <section className={`${pad} py-[clamp(96px,12vw,200px)]`} aria-labelledby="demo-galeria">
        <div className="demo-reveal relative mx-auto max-w-[72rem]">
          <h2 id="demo-galeria" className={`${display} relative z-0 max-w-[12ch] text-[clamp(2.5rem,8vw,7rem)]`}>
            El equipo, de cerca
          </h2>
          <div className="relative z-10 -mt-[3vw] grid items-start gap-6 md:grid-cols-12 md:gap-8">
            <figure className="m-0 overflow-hidden rounded-[2rem] md:col-span-5 md:col-start-1 md:mt-24">
              <Image
                src={`${IMG}/pilates-reformer.jpg`}
                alt="Mujer entrenando de pie sobre un reformer, con una mancuerna en cada mano"
                width={1100}
                height={733}
                sizes="(min-width: 768px) 40vw, 90vw"
                style={{ objectPosition: "42% 40%" }}
                className="aspect-[4/5] w-full object-cover"
              />
            </figure>
            <figure className="m-0 overflow-hidden rounded-[2rem] md:col-span-4 md:col-start-7 md:-mt-6">
              <Image
                src={`${IMG}/pilates-9956559243.jpg`}
                alt="Mujer recostada en un reformer con las piernas elevadas"
                width={900}
                height={600}
                sizes="(min-width: 768px) 33vw, 90vw"
                style={{ objectPosition: "60% 50%" }}
                className="aspect-square w-full object-cover"
              />
            </figure>
            <figure className="m-0 overflow-hidden rounded-[2rem] md:col-span-3 md:col-start-10 md:mt-40">
              <Image
                src={`${IMG}/pilates-9956372676.jpg`}
                alt="Sala de pilates con varios reformers de madera y un espejo"
                width={900}
                height={600}
                sizes="(min-width: 768px) 25vw, 90vw"
                style={{ objectPosition: "55% 50%" }}
                className="aspect-[3/4] w-full object-cover"
              />
            </figure>
          </div>
          <p className="mt-10 max-w-[52ch] text-(--muted)">
            Fotos de referencia del rubro: no son de {content.businessName}. Las del estudio se suman cuando las
            tengamos.
          </p>
        </div>
      </section>

      <section className="px-5 pb-[clamp(72px,10vw,160px)]" aria-labelledby="demo-contacto">
        <div className="demo-reveal grid gap-10 rounded-[2rem] bg-(--field) p-[clamp(28px,5vw,72px)] md:grid-cols-12 md:items-end md:gap-8">
          <div className="md:col-span-7">
            <h2 id="demo-contacto" className={`${display} max-w-[16ch] text-(length:--step-head)`}>
              Escribinos y te contamos cómo seguir
            </h2>
            <div className="mt-10 flex flex-wrap gap-4">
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
                  className={`${btn} bg-(--bg)`}
                >
                  Cómo llegar
                </a>
              )}
            </div>
          </div>
          <dl className="m-0 grid gap-6 md:col-span-4 md:col-start-9">
            {content.address && (
              <div>
                <dt className="font-medium">Dónde</dt>
                <dd className="m-0 mt-1 text-(--muted)">{content.address}</dd>
              </div>
            )}
            {content.phone && (
              <div>
                <dt className="font-medium">Teléfono</dt>
                <dd className="m-0 mt-1 text-(--muted)">
                  {tel ? (
                    <a href={tel} className="underline-offset-4 hover:underline">
                      {content.phone}
                    </a>
                  ) : (
                    content.phone
                  )}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      <footer className="relative overflow-hidden pt-[clamp(32px,6vw,80px)]">
        <p className={`${pad} max-w-[60ch] text-(length:--step-lead) leading-snug`}>
          Pasá a conocer el estudio cuando quieras.
        </p>
        <p
          aria-hidden="true"
          className={`${display} -mb-[0.2em] mt-6 select-none whitespace-nowrap text-center text-[min(26vw,22rem)] leading-[0.8] text-(--field)`}
        >
          {content.businessName.split(/\s+/)[0]}
        </p>
        <div className={`${pad} relative z-10 -mt-[0.5em] bg-(--bg) pb-8 pt-6`}>
          <p className="max-w-[78ch] text-(length:--step-small) leading-relaxed text-(--muted)">
            Fotos y video de referencia, con licencia abierta, vía Wikimedia Commons: “Pilates reformer” de Maddi
            Bazzocco (CC0); “Pilates reformer2” de Aeveraal (CC BY 4.0); “Pilates (9956559243)” y “Pilates (9956372676)”
            de Red CreaDeporte (CC BY 2.0); video “Pilates hundred” de Minus Life (CC BY 3.0, recortado). No son
            imágenes de {content.businessName}.
          </p>
          <p className="mt-4 text-(length:--step-small) text-(--muted)">
            Propuesta de sitio web para {content.businessName}.
          </p>
        </div>
      </footer>
    </div>
  );
}
