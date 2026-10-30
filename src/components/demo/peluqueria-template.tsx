import type { CSSProperties, ReactNode } from "react";
import type { DemoContent } from "@/lib/demos/content";
import { telHref, whatsappHref } from "@/lib/demos/content";
import { fitVw, firstLine, mapsHref, salonPaletteFor, splitLast, splitLines } from "./kit/accent";
import { instrument } from "./kit/fonts";
import { HairStrands } from "./kit/hair-strands";
import { Marquee } from "./kit/marquee";
import { SpinBadge } from "./kit/spin-badge";


const serif = "font-[family-name:var(--font-instrument)]";
const pad = "px-[clamp(20px,5vw,72px)]";
const label = "text-xs font-semibold uppercase tracking-[0.2em]";

const pill =
  "inline-flex items-center justify-center gap-2 rounded-full px-7 py-4 text-base font-semibold transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--accent)";

function Bubble() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        d="M12 3a8.5 8.5 0 0 0-7.3 12.8L3.5 20.5l4.8-1.2A8.5 8.5 0 1 0 12 3Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Star() {
  return (
    <svg viewBox="0 0 24 24" className="mx-7 h-6 w-6 shrink-0" aria-hidden="true">
      <path d="M12 1l2.2 8.8L23 12l-8.8 2.2L12 23l-2.2-8.8L1 12l8.8-2.2Z" fill="currentColor" />
    </svg>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-(--ink)/20 bg-(--paper) px-4 py-2 text-sm">
      <span className="h-1.5 w-1.5 rounded-full bg-(--accent)" aria-hidden="true" />
      {children}
    </span>
  );
}

export function PeluqueriaTemplate({ content }: { content: DemoContent }) {
  const p = salonPaletteFor(content.businessName);
  const tel = telHref(content.phone);
  const wa = whatsappHref(content.whatsapp, "Hola, quiero sacar un turno.");
  const main = wa ?? tel;
  const mainLabel = wa ? "Escribinos por WhatsApp" : content.ctaLabel;
  const maps = mapsHref(content.address);
  const hours = firstLine(content.hours);
  const lines = splitLines(content.businessName);
  const vw = fitVw(lines, 11.5, 50);
  const [, lastWord] = splitLast(lines[lines.length - 1]);
  const lastHead = lines[lines.length - 1].slice(0, lines[lines.length - 1].length - lastWord.length);
  const intro = content.about.split(/(?<=[.!?])\s/)[0]?.slice(0, 160) ?? "";
  const style = {
    "--paper": p.paper,
    "--ink": p.ink,
    "--accent": p.accent,
    "--soft": p.soft,
    "--tone": p.tone,
  } as CSSProperties;

  return (
    <div
      style={style}
      className={`${instrument.variable} relative overflow-hidden bg-(--paper) text-base leading-relaxed text-(--ink)`}
    >
      <header className={`${pad} flex items-center justify-between py-6`}>
        <span className={`${serif} text-2xl italic`}>{content.businessName}</span>
        {main && (
          <a
            href={main}
            className={`${pill} hidden bg-(--ink) py-3 text-sm text-(--paper) md:inline-flex`}
          >
            {wa && <Bubble />}
            {wa ? "WhatsApp" : content.ctaLabel}
          </a>
        )}
      </header>

      <section className={`${pad} grid items-center gap-12 pb-[clamp(56px,8vw,120px)] pt-[clamp(8px,3vw,40px)] md:grid-cols-[1.15fr_0.85fr]`}>
        <div>
          {content.tagline && (
            <p className={`${label} demo-rise mb-6 flex items-center gap-4 text-(--accent)`}>
              <span className="h-px w-12 bg-(--accent)" aria-hidden="true" />
              {content.tagline}
            </p>
          )}
          <p
            role="heading"
            aria-level={1}
            className={`${serif} leading-[0.92] tracking-[-0.03em]`}
            style={{ fontSize: `min(${vw}vw, 10rem)` }}
          >
            {lines.map((l, i) =>
              i < lines.length - 1 ? (
                <span key={i} className="block overflow-hidden pb-[0.06em]">
                  <span className="demo-line" style={{ "--d": `${i * 110}ms` } as CSSProperties}>
                    {l}
                  </span>
                </span>
              ) : (
                <span key={i} className="block overflow-hidden pb-[0.06em]">
                  <span className="demo-line" style={{ "--d": `${i * 110}ms` } as CSSProperties}>
                    {lastHead}
                    <em className="text-(--accent)">{lastWord}</em>
                  </span>
                </span>
              ),
            )}
          </p>
          {intro && <p className="mt-8 max-w-[42ch] text-lg text-(--ink)/75">{intro}</p>}
          <div className="mt-9 flex flex-wrap items-center gap-3">
            {main && (
              <a href={main} className={`${pill} bg-(--accent) text-white`}>
                {wa && <Bubble />}
                {mainLabel}
              </a>
            )}
            {maps && (
              <a
                href={maps}
                target="_blank"
                rel="noopener noreferrer"
                className={`${pill} border-2 border-(--ink) text-(--ink)`}
              >
                Cómo llegar ↗
              </a>
            )}
          </div>
          {(hours || content.address) && (
            <div className="mt-8 flex flex-wrap gap-2">
              {hours && <Chip>{hours}</Chip>}
              {content.address && <Chip>{content.address}</Chip>}
            </div>
          )}
        </div>

        <div className="relative mx-auto aspect-[4/5] w-full max-w-md md:max-w-none">
          <div className="absolute inset-0 overflow-hidden rounded-t-full bg-(--tone) text-(--ink)">
            <HairStrands className="h-full w-full" />
          </div>
          <div
            aria-hidden="true"
            className="absolute -right-[8%] top-[6%] aspect-square w-[36%] rounded-full bg-(--soft) mix-blend-multiply"
          />
          <div
            aria-hidden="true"
            className="absolute -left-[5%] bottom-[24%] aspect-square w-[15%] rounded-full border-2 border-(--ink)"
          />
          {main && (
            <div className="absolute -bottom-6 -left-2 md:-left-8">
              <SpinBadge
                text="Reservá tu turno"
                href={main}
                label={mainLabel}
                size={150}
                className="bg-(--ink) text-(--paper)"
              >
                <span className={`${serif} block text-3xl italic leading-none`}>Turnos</span>
              </SpinBadge>
            </div>
          )}
        </div>
      </section>

      {content.services.length > 0 && (
        <>
          <div className="-rotate-[1.5deg] scale-x-105 bg-(--accent) py-4 text-(--paper)">
            <Marquee>
              {content.services.map((s) => (
                <span key={s.name} className="flex items-center">
                  <span className={`${serif} text-[clamp(2rem,5vw,4rem)] italic leading-none`}>{s.name}</span>
                  <Star />
                </span>
              ))}
            </Marquee>
          </div>

          <section className={`${pad} demo-reveal py-[clamp(72px,10vw,150px)]`} aria-labelledby="demo-servicios">
            <h2 id="demo-servicios" className={`${label} mb-10 text-(--accent)`}>
              Servicios
            </h2>
            <ul className="m-0 grid list-none grid-cols-1 gap-5 p-0 sm:grid-cols-2 lg:grid-cols-4">
              {content.services.map((s, i) => (
                <li
                  key={s.name}
                  style={{ background: ["var(--soft)", "var(--tone)", "var(--paper)", "var(--soft)"][i % 4] }}
                  className={`flex min-h-[340px] flex-col justify-end rounded-t-[999px] rounded-b-[28px] p-7 pt-24 ${
                    i % 4 === 2 ? "border border-(--ink)/25" : ""
                  } ${i % 2 === 1 ? "lg:translate-y-10" : ""}`}
                >
                  <span className={`${label} mb-3 text-(--accent)`}>{String(i + 1).padStart(2, "0")}</span>
                  <span className={`${serif} text-4xl leading-none`}>{s.name}</span>
                  {s.description && <span className="mt-3 text-(--ink)/75">{s.description}</span>}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      {content.about && (
        <section
          className={`${pad} demo-reveal relative py-[clamp(72px,10vw,150px)] text-center`}
          aria-labelledby="demo-nosotros"
        >
          <div aria-hidden="true" className="absolute left-[6%] top-[14%] h-24 w-24 rounded-full bg-(--soft)" />
          <div aria-hidden="true" className="absolute bottom-[12%] right-[8%] h-40 w-40 rounded-t-full bg-(--tone)" />
          <h2 id="demo-nosotros" className={`${label} relative mb-8 text-(--accent)`}>
            Sobre nosotros
          </h2>
          <p
            className={`${serif} relative mx-auto max-w-[24ch] whitespace-pre-line text-[clamp(2rem,5vw,4.5rem)] italic leading-[1.05] tracking-[-0.02em]`}
          >
            {content.about}
          </p>
        </section>
      )}

      <section
        className={`demo-reveal mx-[clamp(12px,3vw,40px)] mb-[clamp(12px,3vw,40px)] rounded-[clamp(28px,5vw,64px)] bg-(--ink) ${pad} py-[clamp(56px,8vw,120px)] text-(--paper)`}
        aria-labelledby="demo-contacto"
      >
        <h2 id="demo-contacto" className={`${label} mb-6 text-(--soft)`}>
          Visitanos
        </h2>
        <p className={`${serif} max-w-[14ch] text-[clamp(3rem,8vw,7.5rem)] leading-[0.95] tracking-[-0.03em]`}>
          Reservá tu <em className="text-(--soft)">turno</em>
        </p>
        <div className="mt-12 grid gap-10 md:grid-cols-3">
          {content.address && (
            <div>
              <p className={`${label} text-(--soft)`}>Dirección</p>
              <p className="mt-2 text-xl">{content.address}</p>
            </div>
          )}
          {content.hours && (
            <div>
              <p className={`${label} text-(--soft)`}>Horarios</p>
              <p className="mt-2 whitespace-pre-line text-xl">{content.hours}</p>
            </div>
          )}
          {content.phone && (
            <div>
              <p className={`${label} text-(--soft)`}>Teléfono</p>
              {tel ? (
                <a href={tel} className="mt-2 block text-xl underline-offset-4 hover:underline">
                  {content.phone}
                </a>
              ) : (
                <p className="mt-2 text-xl">{content.phone}</p>
              )}
            </div>
          )}
        </div>
        {main && (
          <a href={main} className={`${pill} mt-12 bg-(--soft) text-(--ink)`}>
            {wa && <Bubble />}
            {mainLabel}
          </a>
        )}
      </section>

      <footer className={`${pad} pb-28 pt-6 text-center md:pb-8`}>
        <p className={`${serif} text-[clamp(2rem,6vw,5rem)] italic leading-none text-(--ink)/80`}>
          {content.businessName}
        </p>
        <p className="mt-4 text-xs text-(--ink)/60">Propuesta de sitio web para {content.businessName}.</p>
      </footer>

      {main && (
        <div className="sticky bottom-3 z-30 mx-4 mb-3 md:hidden">
          <a href={main} className={`${pill} w-full bg-(--accent) text-white shadow-[0_10px_30px_-8px_rgba(0,0,0,0.45)]`}>
            {wa && <Bubble />}
            {mainLabel}
          </a>
        </div>
      )}
    </div>
  );
}
