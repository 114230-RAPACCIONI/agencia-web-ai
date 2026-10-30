import type { CSSProperties, ReactNode } from "react";
import { parseDemoContent, type DemoContent } from "@/lib/demos/content";
import { contrast, type DesignSpec, type Motif } from "@/lib/demos/design-spec";
import { ctaOf } from "../kit/cta";
import { FONT_MAP } from "./fonts";
import { Chapter, ParallaxLayer, PinSteps, ProgressLine, ReadingProgress } from "./motion";

/** Texto sobre el acento: el de mejor contraste entre negro, blanco y la paleta. */
function onAccent(spec: DesignSpec): string {
  const { accent, bg, ink } = spec.palette;
  return [bg, ink, "#000000", "#ffffff"].sort((a, b) => contrast(b, accent) - contrast(a, accent))[0];
}

function mix(hex: string, alpha: number): string {
  return `${hex}${Math.round(alpha * 255).toString(16).padStart(2, "0")}`;
}

function MotifSvg({ motif, color }: { motif: Motif; color: string }) {
  if (motif === "none") return null;
  const stroke = mix(color, 0.35);
  const size = 480;
  const shapes: Record<Exclude<Motif, "none">, ReactNode> = {
    grid: Array.from({ length: 9 }, (_, i) => (
      <g key={i}>
        <line x1={i * 60} y1={0} x2={i * 60} y2={size} stroke={stroke} />
        <line x1={0} y1={i * 60} x2={size} y2={i * 60} stroke={stroke} />
      </g>
    )),
    lines: Array.from({ length: 12 }, (_, i) => <line key={i} x1={0} y1={i * 40} x2={size} y2={i * 40 + 120} stroke={stroke} strokeWidth={2} />),
    dots: Array.from({ length: 64 }, (_, i) => <circle key={i} cx={30 + (i % 8) * 60} cy={30 + Math.floor(i / 8) * 60} r={4} fill={stroke} />),
    blocks: [0, 1, 2, 3].map((i) => <rect key={i} x={i * 100} y={i * 80} width={90} height={70} fill="none" stroke={stroke} strokeWidth={2} />),
    waves: Array.from({ length: 6 }, (_, i) => (
      <path key={i} d={`M0 ${60 + i * 60} Q 120 ${i * 60} 240 ${60 + i * 60} T 480 ${60 + i * 60}`} fill="none" stroke={stroke} strokeWidth={2} />
    )),
    rings: [60, 120, 180, 240].map((r) => <circle key={r} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={stroke} strokeWidth={2} />),
  };
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {shapes[motif]}
    </svg>
  );
}

type Ctx = { spec: DesignSpec; c: DemoContent; accentText: string };

function Button({ ctx, children }: { ctx: Ctx; children?: ReactNode }) {
  const cta = ctaOf(ctx.c);
  if (!cta.href) return null;
  return (
    <a
      href={cta.href}
      {...(cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      style={{
        display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 44,
        padding: "0 28px", borderRadius: 999, background: ctx.spec.palette.accent, color: ctx.accentText,
        fontWeight: 700, textDecoration: "none",
      }}
    >
      {children ?? cta.label}
    </a>
  );
}

const wrap: CSSProperties = { maxWidth: 1120, margin: "0 auto", padding: "96px 24px", position: "relative" };

function Hero({ ctx, scroll }: { ctx: Ctx; scroll: DesignSpec["chapters"][number]["scroll"] }) {
  const { spec, c } = ctx;
  const { palette: p, hero } = spec;
  const title: CSSProperties = {
    fontFamily: "var(--gd-display)", lineHeight: 0.98, margin: 0, color: p.ink, letterSpacing: "-0.02em",
    fontSize: hero === "giant-type" ? "clamp(56px, 13vw, 168px)" : "clamp(40px, 7vw, 88px)",
  };
  const copy = (
    <div style={{ display: "grid", gap: 24, alignContent: "center", textAlign: hero === "stacked" ? "center" : "left", justifyItems: hero === "stacked" ? "center" : "start" }}>
      <h1 style={title}>{c.businessName}</h1>
      {c.tagline && <p style={{ margin: 0, fontSize: 20, maxWidth: 560, color: mix(p.ink, 0.8) }}>{c.tagline}</p>}
      <Button ctx={ctx} />
    </div>
  );
  const art = (
    <div style={{ position: "relative", minHeight: 260, borderRadius: 24, background: p.surface, overflow: "hidden" }}>
      <ParallaxLayer className="gd-art"><MotifSvg motif={spec.motif === "none" ? "rings" : spec.motif} color={p.accent} /></ParallaxLayer>
    </div>
  );
  const layouts: Record<typeof hero, ReactNode> = {
    split: <div style={{ display: "grid", gap: 48, gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>{copy}{art}</div>,
    stacked: <div style={{ display: "grid", gap: 40 }}>{copy}<div style={{ height: 200, borderRadius: 24, background: p.surface, overflow: "hidden" }}><MotifSvg motif={spec.motif} color={p.accent} /></div></div>,
    "giant-type": <div style={{ display: "grid", gap: 32 }}>{copy}</div>,
    offset: <div style={{ display: "grid", gap: 40, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", alignItems: "end" }}><div style={{ transform: "translateY(-24px)" }}>{art}</div>{copy}</div>,
    "full-bleed": <div style={{ position: "relative", minHeight: "70vh", display: "grid", alignItems: "center" }}><div style={{ position: "absolute", inset: 0, opacity: 0.6 }} aria-hidden><MotifSvg motif={spec.motif} color={p.accent} /></div><div style={{ position: "relative" }}>{copy}</div></div>,
  };
  return (
    <Chapter scroll={scroll} style={{ background: p.bg, minHeight: "88vh", display: "grid", alignItems: "center" }}>
      <div style={{ ...wrap, width: "100%" }}>{layouts[hero]}</div>
    </Chapter>
  );
}

function Heading({ ctx, children }: { ctx: Ctx; children: ReactNode }) {
  return (
    <h2 style={{ fontFamily: "var(--gd-display)", fontSize: "clamp(30px, 5vw, 56px)", margin: "0 0 32px", color: ctx.spec.palette.ink, lineHeight: 1.05 }}>
      {children}
    </h2>
  );
}

/** Devuelve null si el negocio no cargó datos para ese capítulo: nunca se rellena con inventos. */
function renderChapter(ctx: Ctx, ch: DesignSpec["chapters"][number], i: number): ReactNode {
  const { spec, c } = ctx;
  const p = spec.palette;
  const alt = i % 2 === 1;
  const bg = alt ? p.surface : p.bg;
  const sec = (children: ReactNode, extra?: CSSProperties) => (
    <Chapter key={i} scroll={ch.scroll === "pin-steps" || ch.scroll === "progress-draw" || ch.scroll === "parallax-layer" || ch.scroll === "color-shift" ? "reveal" : ch.scroll} style={{ background: bg, transition: "background-color 280ms ease-out", ...extra }}>
      <div style={wrap}>{children}</div>
    </Chapter>
  );
  switch (ch.kind) {
    case "hero":
      return <Hero key={i} ctx={ctx} scroll={ch.scroll === "stagger" ? "stagger" : "reveal"} />;
    case "statement":
      if (!c.about) return null;
      return sec(<p style={{ fontFamily: "var(--gd-display)", fontSize: "clamp(26px, 4.4vw, 52px)", lineHeight: 1.15, margin: 0, maxWidth: 900, color: p.ink }}>{c.about}</p>);
    case "services-board":
      if (!c.services.length) return null;
      return sec(
        <>
          <Heading ctx={ctx}>Servicios</Heading>
          <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
            {c.services.map((s, k) => (
              <div key={k} style={{ padding: 24, borderRadius: 20, background: alt ? p.bg : p.surface, border: `1px solid ${mix(p.ink, 0.12)}` }}>
                <h3 style={{ margin: 0, fontFamily: "var(--gd-display)", fontSize: 22, color: p.ink }}>{s.name}</h3>
                {s.description && <p style={{ margin: "8px 0 0", color: mix(p.ink, 0.8) }}>{s.description}</p>}
              </div>
            ))}
          </div>
        </>,
      );
    case "services-steps":
      if (!c.services.length) return null;
      return (
        <Chapter key={i} scroll="reveal" style={{ background: bg }}>
          <div style={wrap}>
            <Heading ctx={ctx}>Cómo trabajamos</Heading>
            {ch.scroll === "pin-steps" ? (
              <PinSteps steps={c.services} accent={p.accent} ink={p.ink} muted={mix(p.ink, 0.8)} />
            ) : (
              <div style={{ display: "flex", gap: 24 }}>
                {ch.scroll === "progress-draw" && <ProgressLine color={p.accent} />}
                <ol style={{ margin: 0, paddingLeft: 24, display: "grid", gap: 16, color: p.ink }}>
                  {c.services.map((s, k) => (
                    <li key={k}><strong>{s.name}</strong>{s.description && <span style={{ display: "block", color: mix(p.ink, 0.8) }}>{s.description}</span>}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </Chapter>
      );
    case "about-story":
      if (!c.about) return null;
      return sec(
        <div style={{ display: "flex", gap: 24 }}>
          {ch.scroll === "progress-draw" && <ProgressLine color={p.accent} />}
          <div>
            <Heading ctx={ctx}>Quiénes somos</Heading>
            <p style={{ margin: 0, fontSize: 20, maxWidth: 680, color: mix(p.ink, 0.88) }}>{c.about}</p>
          </div>
        </div>,
      );
    case "numbers-free": {
      const facts = [["Horarios", c.hours], ["Dirección", c.address], ["Teléfono", c.phone]].filter(([, v]) => v);
      if (!facts.length) return null;
      return sec(
        <dl style={{ display: "grid", gap: 24, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", margin: 0 }}>
          {facts.map(([k, v]) => (
            <div key={k} style={{ borderTop: `2px solid ${p.accent}`, paddingTop: 12 }}>
              <dt style={{ fontSize: 14, color: mix(p.ink, 0.75), textTransform: "uppercase", letterSpacing: "0.08em" }}>{k}</dt>
              <dd style={{ margin: "6px 0 0", fontFamily: "var(--gd-display)", fontSize: 24, color: p.ink }}>{v}</dd>
            </div>
          ))}
        </dl>,
      );
    }
    case "contact-cta":
      return sec(
        <div style={{ display: "grid", gap: 20, justifyItems: "start" }}>
          <Heading ctx={ctx}>{c.businessName}</Heading>
          <Button ctx={ctx} />
          {[c.phone, c.address, c.hours].filter(Boolean).map((v) => (
            <p key={v} style={{ margin: 0, color: mix(p.ink, 0.85) }}>{v}</p>
          ))}
        </div>,
        { background: p.surface },
      );
  }
}

/** Renderiza una demo `generated`: el spec decide la forma; el texto sale solo de `DemoContent`. */
export function GeneratedDemo({ spec, content }: { spec: DesignSpec; content: unknown }) {
  const c = parseDemoContent(content);
  const fonts = FONT_MAP[spec.fontPair];
  const ctx: Ctx = { spec, c, accentText: onAccent(spec) };
  const vars = {
    "--gd-display": fonts.display.family,
    "--gd-body": fonts.body.family,
    background: spec.palette.bg,
    color: spec.palette.ink,
    fontFamily: "var(--gd-body)",
    lineHeight: 1.55,
  } as CSSProperties;
  return (
    <main className="gd" style={vars}>
      <ReadingProgress color={spec.palette.accent} />
      {spec.chapters.map((ch, i) => renderChapter(ctx, ch, i))}
    </main>
  );
}
