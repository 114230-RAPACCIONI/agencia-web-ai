# constructoras-arquitectura

> Referencias de 21st.dev. Ver `README.md` para reglas de adaptación. Boilerplate shadcn omitido.

## hero: featured-project-hero

Fuente: https://21st.dev/@ibrandify/components/featured-project-hero
Deps npm: ninguna (CSS propio embebido; usa tokens shadcn `bg-primary`, `border-border`, etc.).
Nota: sin framer-motion; la animación es una keyframe CSS. Candidato a portfolio con tabs accesibles.

~~~~tsx
// featured-project-hero.tsx
"use client";

import * as React from "react";

export interface FeaturedProject {
  id: string;
  name: string;
  category: string;
  year: string;
  summary: string;
  services: readonly string[];
  outcome: string;
  /** A custom image, illustration, or product preview. */
  visual?: React.ReactNode;
  /** Describes a decorative preview as one image to assistive technology. */
  visualDescription?: string;
  /** A real case-study route; links take priority over the callback. */
  href?: string;
}

export interface FeaturedProjectHeroProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title" | "children" | "onChange"> {
  title?: string;
  description?: string;
  eyebrow?: string;
  projects: readonly FeaturedProject[];
  defaultProjectId?: string;
  activeProjectId?: string;
  onProjectChange?: (project: FeaturedProject, index: number) => void;
  onOpenProject?: (id: string) => void;
  actionLabel?: string;
  showServices?: boolean;
  showOutcome?: boolean;
  showProjectCount?: boolean;
}

const styles = `
.fph {width:100%;min-width:0;container-type:inline-size;font-family:inherit;box-sizing:border-box}
.fph *, .fph *::before, .fph *::after {box-sizing:border-box}
.fph button,.fph a {font:inherit;-webkit-tap-highlight-color:transparent}
.fph button {cursor:pointer}
.fph :focus-visible {outline:2px solid var(--color-ring,currentColor);outline-offset:4px}
.fph__eyebrow {display:flex;align-items:center;gap:10px;font-size:10px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;margin-bottom:18px}
.fph__eyebrow::before {content:"";width:24px;height:2px;background:currentColor;flex-shrink:0}
.fph__header {display:grid;grid-template-columns:1.3fr 1fr;align-items:end;gap:40px}
.fph__title {margin:0;font-size:clamp(30px,5.2cqw,52px);line-height:1.08;letter-spacing:-.055em;font-weight:550;text-wrap:balance;max-width:18ch;overflow-wrap:anywhere}
.fph__intro {display:grid;gap:16px;justify-items:start}
.fph__description {margin:0;max-width:38ch;font-size:13px;line-height:1.7;text-wrap:pretty}
.fph__count {display:flex;align-items:center;gap:8px;font-size:10px;letter-spacing:.045em}
.fph__count strong {font-size:11px;font-weight:500;font-variant-numeric:tabular-nums}
.fph__tabs {display:flex;gap:8px;overflow-x:auto;scrollbar-width:thin;border-bottom-width:1px;padding:5px 2px 18px;margin:28px -2px 28px;scroll-padding-inline:2px}
.fph__tab {display:inline-flex;align-items:center;gap:9px;flex:0 0 auto;min-height:44px;padding:8px 14px 8px 9px;border:1px solid transparent;border-radius:12px;background:transparent;font-size:12px;transition:background .2s,color .2s,border-color .2s;white-space:nowrap}
.fph__tab:hover {background:color-mix(in srgb,currentColor 5%,transparent)}
.fph__tab[aria-selected=true] {border-color:inherit}
.fph__tab-number {display:grid;place-items:center;width:25px;height:25px;border-radius:8px;font-size:9px;font-variant-numeric:tabular-nums;transition:background .2s,color .2s}
.fph__panel {display:grid;grid-template-columns:1.22fr 1fr;gap:36px;align-items:center;animation:fph-enter .4s cubic-bezier(.22,1,.36,1) both;min-width:0}
.fph__visual {position:relative;min-width:0;aspect-ratio:1.12;border:1px solid;border-color:inherit;border-radius:22px;overflow:hidden}
.fph__visual-content {height:100%;width:100%}
.fph__placeholder {height:100%;display:grid;place-items:center;padding:25px;font-size:clamp(28px,5cqw,46px);font-weight:550;letter-spacing:-.05em;background:linear-gradient(145deg,color-mix(in srgb,currentColor 5%,transparent),transparent)}
.fph__info {min-width:0;padding:6px 0}
.fph__meta {display:flex;align-items:center;gap:8px;font-size:10px;font-weight:500;text-transform:uppercase;letter-spacing:.12em;margin-bottom:17px;flex-wrap:wrap}
.fph__meta-separator {opacity:.4}
.fph__name {margin:0 0 16px;font-size:clamp(30px,4.7cqw,44px);font-weight:550;line-height:1.08;letter-spacing:-.055em;overflow-wrap:anywhere}
.fph__summary {margin:0;max-width:40ch;font-size:14px;line-height:1.7;text-wrap:pretty;overflow-wrap:anywhere}
.fph__services {display:flex;flex-wrap:wrap;gap:6px;margin:20px 0 0;padding:0;list-style:none}
.fph__service {border:1px solid;border-color:inherit;border-radius:7px;padding:5px 8px;font-size:10px;line-height:1.4}
.fph__outcome {margin:23px 0 0;border-top-width:1px;padding-top:18px}
.fph__outcome-label {display:block;margin-bottom:6px;font-size:9px;letter-spacing:.13em;text-transform:uppercase}
.fph__outcome p {margin:0;max-width:38ch;font-size:12px;line-height:1.65}
.fph__action {display:inline-flex;align-items:center;justify-content:space-between;gap:26px;min-height:44px;margin-top:24px;padding:12px 16px;border:0;border-radius:11px;text-decoration:none;font-size:12px;font-weight:500;line-height:1.5;transition:opacity .2s,transform .2s}
.fph__action:hover {opacity:.87}
.fph__action svg {transition:transform .2s;flex-shrink:0}
.fph__action:hover svg {transform:translate(2px,-2px)}
.fph__action:active {transform:translateY(1px)}
.fph__empty {display:grid;justify-items:center;text-align:center;gap:7px;min-height:260px;align-content:center;border:1px dashed;border-color:inherit;border-radius:22px;margin-top:28px;padding:28px}
.fph__empty strong {font-size:17px;font-weight:550;letter-spacing:-.025em}
.fph__empty p {margin:0;font-size:12px;line-height:1.7}
@keyframes fph-enter {from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
@container (max-width:700px) {.fph__panel{grid-template-columns:1fr;gap:25px}.fph__visual{aspect-ratio:1.25}.fph__info{padding:0}.fph__header{grid-template-columns:1fr;gap:16px}.fph__intro{gap:12px}.fph__description{max-width:48ch}.fph__name{font-size:36px}.fph__title{max-width:20ch}.fph__tabs{margin-top:22px}}
@container (max-width:370px) {.fph__title{font-size:32px}.fph__tab{padding-right:11px;gap:7px}.fph__tabs{gap:2px}.fph__visual{aspect-ratio:1.1}.fph__name{font-size:32px}}
@media (prefers-reduced-motion:reduce) {.fph *, .fph *::before, .fph *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
`;

function Arrow() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" /></svg>;
}

/** A portfolio hero with accessible project tabs and consumer-owned case-study actions. */
export function FeaturedProjectHero({
  title = "Selected work", description, eyebrow = "Featured projects", projects = [],
  defaultProjectId, activeProjectId, onProjectChange, onOpenProject,
  actionLabel = "Explore case study", showServices = true, showOutcome = true,
  showProjectCount = true, className = "", ...rest
}: FeaturedProjectHeroProps) {
  const uid = React.useId();
  const tabs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const [selectedId, setSelectedId] = React.useState(defaultProjectId ?? projects[0]?.id ?? "");
  const selectedIndex = Math.max(0, projects.findIndex(project => project.id === (activeProjectId ?? selectedId)));
  const project = projects[selectedIndex];
  const panelId = `${uid}-panel`;

  const select = (index: number) => {
    const next = projects[index];
    if (!next || next.id === project?.id) return;
    if (activeProjectId === undefined) setSelectedId(next.id);
    onProjectChange?.(next, index);
  };

  return (
    <section {...rest} className={`fph text-foreground ${className}`} aria-labelledby={`${uid}-title`}>
      <style>{styles}</style>
      <div className="fph__eyebrow text-muted-foreground">{eyebrow}</div>
      <header className="fph__header">
        <h2 id={`${uid}-title`} className="fph__title">{title}</h2>
        <div className="fph__intro">
          {description && <p className="fph__description text-muted-foreground">{description}</p>}
          {showProjectCount && <span className="fph__count text-muted-foreground">Selected work <span aria-hidden="true">/</span><strong className="text-foreground">{String(projects.length).padStart(2, "0")} {projects.length === 1 ? "project" : "projects"}</strong></span>}
        </div>
      </header>
      {project ? <>
        <div className="fph__tabs border-border" role="tablist" aria-label="Featured projects" aria-orientation="horizontal">
          {projects.map((item, index) => <button key={item.id} ref={node => { tabs.current[index] = node; }} type="button" role="tab"
            id={`${uid}-tab-${index}`} aria-controls={panelId} aria-selected={index === selectedIndex} tabIndex={index === selectedIndex ? 0 : -1}
            className={`fph__tab border-border ${index === selectedIndex ? "bg-muted/50 text-foreground" : "text-muted-foreground"}`}
            onClick={() => select(index)}
            onKeyDown={event => {
              if (event.altKey || event.ctrlKey || event.metaKey || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
              event.preventDefault();
              const next = event.key === "Home" ? 0 : event.key === "End" ? projects.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + projects.length) % projects.length;
              select(next);
              tabs.current[next]?.focus();
            }}>
            <span className={`fph__tab-number ${index === selectedIndex ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>{item.name}
          </button>)}
        </div>
        <article key={project.id} className="fph__panel" id={panelId} role="tabpanel" aria-labelledby={`${uid}-tab-${selectedIndex}`} tabIndex={0}>
          <div className="fph__visual border-border bg-muted/40" role={project.visualDescription ? "img" : undefined} aria-label={project.visualDescription}>
            <div className="fph__visual-content" aria-hidden={project.visualDescription ? true : undefined}>
              {project.visual ?? <div className="fph__placeholder text-muted-foreground">{project.name}</div>}
            </div>
          </div>
          <div className="fph__info">
            <div className="fph__meta text-muted-foreground"><span>{project.category}</span><span className="fph__meta-separator" aria-hidden="true">/</span><span>{project.year}</span></div>
            <h3 className="fph__name">{project.name}</h3>
            <p className="fph__summary text-muted-foreground">{project.summary}</p>
            {showServices && project.services.length > 0 && <ul className="fph__services border-border" aria-label="Project services">{project.services.map((service, index) => <li key={`${service}-${index}`} className="fph__service border-border bg-card text-muted-foreground">{service}</li>)}</ul>}
            {showOutcome && project.outcome && <div className="fph__outcome border-border"><span className="fph__outcome-label text-muted-foreground">The difference</span><p>{project.outcome}</p></div>}
            {project.href ? <a className="fph__action bg-primary text-primary-foreground" href={project.href}>{actionLabel}<Arrow /></a> : onOpenProject ? <button type="button" className="fph__action bg-primary text-primary-foreground" onClick={() => onOpenProject(project.id)}>{actionLabel}<Arrow /></button> : null}
          </div>
        </article>
      </> : <div className="fph__empty border-border bg-muted/20 text-muted-foreground" role="status"><strong className="text-foreground">No projects yet</strong><p>Add a project to start your selected-work collection.</p></div>}
    </section>
  );
}

export default FeaturedProjectHero;
~~~~

Demo (resumen): el `demo.tsx` original arma 3 proyectos ficticios con `ProductPreview` (mockups CSS) y un `<dialog>` de caso de estudio con `showModal()`, cierre por click fuera y `onOpenProject`. Para constructoras: reemplazar `visual` por fotos reales de obras del cliente y `caseNotes` por el caso real; no inventar proyectos.

## portfolio: animated-gallery

Fuente: https://21st.dev/@youcefbnm/components/animated-gallery/animated-scroll-gallery
Deps npm: `motion` (→ `framer-motion`), `lucide-react`; shadcn `button`.
Nota: scroll 3D con `useScroll` + `useTransform` (rotateX 75→0, columnas con parallax). Sticky 350vh: probar en móvil y con reduced-motion.

~~~~tsx
// animated-gallery.tsx
"use client" 

import * as React from "react"

import {
  HTMLMotionProps,
  MotionValue,
  Variants,
  motion,
  useScroll,
  useTransform,
} from "motion/react"

import { cn } from "@/lib/utils"

interface ContainerScrollContextValue {
  scrollYProgress: MotionValue<number>
}

const SPRING_CONFIG = {
  type: "spring",
  stiffness: 100,
  damping: 16,
  mass: 0.75,
  restDelta: 0.005,
  duration: 0.3,
}
const blurVariants: Variants = {
  hidden: {
    filter: "blur(10px)",
    opacity: 0,
  },
  visible: {
    filter: "blur(0px)",
    opacity: 1,
  },
}

const ContainerScrollContext = React.createContext<
  ContainerScrollContextValue | undefined
>(undefined)
function useContainerScrollContext() {
  const context = React.useContext(ContainerScrollContext)
  if (!context) {
    throw new Error(
      "useContainerScrollContext must be used within a ContainerScroll Component"
    )
  }
  return context
}
export const ContainerScroll = ({
  children,
  className,
  style,
  ...props
}: React.HtmlHTMLAttributes<HTMLDivElement>) => {
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: scrollRef,
  })
  return (
    <ContainerScrollContext.Provider value={{ scrollYProgress }}>
      <div
        ref={scrollRef}
        className={cn("relative min-h-[120vh]", className)}
        style={{
          perspective: "1000px",
          perspectiveOrigin: "center top",
          transformStyle: "preserve-3d",
          ...style,
        }}
        {...props}
      >
        {children}
      </div>
    </ContainerScrollContext.Provider>
  )
}
ContainerScroll.displayName = "ContainerScroll"
export const ContainerSticky = ({
  className,
  style,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => {
  return (
    <div
      className={cn(
        "sticky left-0 top-0 min-h-[30rem] w-full overflow-hidden",
        className
      )}
      style={{
        perspective: "1000px",
        perspectiveOrigin: "center top",
        transformStyle: "preserve-3d",
        transformOrigin: "50% 50%",
        ...style,
      }}
      {...props}
    />
  )
}
ContainerSticky.displayName = "ContainerSticky"

export const GalleryContainer = ({
  children,
  className,
  style,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & HTMLMotionProps<"div">) => {
  const { scrollYProgress } = useContainerScrollContext()
  const rotateX = useTransform(scrollYProgress, [0, 0.5], [75, 0])
  const scale = useTransform(scrollYProgress, [0.5, 0.9], [1.2, 1])

  return (
    <motion.div
      className={cn(
        "relative grid size-full grid-cols-3 gap-2 rounded-2xl",
        className
      )}
      style={{
        rotateX,
        scale,
        transformStyle: "preserve-3d",
        perspective: "1000px",
        ...style,
      }}
      {...props}
    >
      {children}
    </motion.div>
  )
}
GalleryContainer.displayName = "GalleryContainer"

export const GalleryCol = ({
  className,
  style,
  yRange = ["0%", "-10%"],
  ...props
}: HTMLMotionProps<"div"> & { yRange?: string[] }) => {
  const { scrollYProgress } = useContainerScrollContext()
  const y = useTransform(scrollYProgress, [0.5, 1], yRange)

  return (
    <motion.div
      className={cn("relative flex w-full flex-col gap-2 ", className)}
      style={{
        y,
        ...style,
      }}
      {...props}
    />
  )
}
GalleryCol.displayName = "GalleryCol"

export const ContainerStagger = React.forwardRef<
  HTMLDivElement,
  HTMLMotionProps<"div">
>(({ className, viewport, transition, ...props }, ref) => {
  return (
    <motion.div
      className={cn("relative", className)}
      ref={ref}
      initial="hidden"
      whileInView={"visible"}
      viewport={{ once: true || viewport?.once, ...viewport }}
      transition={{
        staggerChildren: transition?.staggerChildren || 0.2,
        ...transition,
      }}
      {...props}
    />
  )
})
ContainerStagger.displayName = "ContainerStagger"

export const ContainerAnimated = React.forwardRef<
  HTMLDivElement,
  HTMLMotionProps<"div">
>(({ className, transition, ...props }, ref) => {
  return (
    <motion.div
      ref={ref}
      className={cn(className)}
      variants={blurVariants}
      transition={SPRING_CONFIG || transition}
      {...props}
    />
  )
})
ContainerAnimated.displayName = "ContainerAnimated"
~~~~

~~~~tsx
// demo.tsx (imágenes cdn.21st.dev → reemplazar por fotos reales de obras)
import { ContainerAnimated,
  ContainerScroll,
  ContainerStagger,
  ContainerSticky,
  GalleryCol,
  GalleryContainer } from "@/components/blocks/animated-gallery"
import { Button } from "@/components/ui/button"
import { VideoIcon } from "lucide-react"

const IMAGES_1 = [ /* 4 urls */ ]
const IMAGES_2 = [ /* 4 urls */ ]
const IMAGES_3 = [ /* 4 urls */ ]

export const DemoVariant1 = () => {
  return (
    <div className="relative bg-white ">
      <ContainerStagger className="relative z-[9999] -mb-12 place-self-center px-6 pt-12 text-center">
        <ContainerAnimated>
          <h1 className="font-serif text-4xl font-extralight  md:text-5xl">
            Your{" "}
            <span className=" font-serif font-extralight text-indigo-600">
              one source
            </span>
          </h1>
        </ContainerAnimated>
        <ContainerAnimated>
          <h1 className="font-serif text-4xl font-extralight md:text-5xl">
            for all your designs
          </h1>
        </ContainerAnimated>

        <ContainerAnimated className="my-4">
          <p className="leading-normal tracking-tight text-muted-foreground">
            No waste of time and money, we provide you with
            <br /> collection of designs to plan your next project.
          </p>
        </ContainerAnimated>

        <ContainerAnimated>
          <Button className="gap-1 bg-indigo-700">
            Book free call <VideoIcon className="size-4  " />
          </Button>
          <Button variant={"link"} className="text-sencondary">
            About Us
          </Button>
        </ContainerAnimated>
      </ContainerStagger>
      <div className="pointer-events-none absolute z-10 h-[70vh] w-full "
      style={{
            background: "linear-gradient(to right, gray, rebeccapurple, blue)",
            filter: "blur(84px)",
            mixBlendMode: "screen",
          }}
      />

      <ContainerScroll className="relative h-[350vh]">
        <ContainerSticky className="h-svh">
          <GalleryContainer className="">
            <GalleryCol yRange={["-10%", "2%"]} className="-mt-2">
              {IMAGES_1.map((imageUrl, index) => (
                <img key={index} className="aspect-video block h-auto max-h-full w-full  rounded-md  object-cover shadow" src={imageUrl} alt="gallery item" />
              ))}
            </GalleryCol>
            <GalleryCol className="mt-[-50%]" yRange={["15%", "5%"]}>
              {IMAGES_2.map((imageUrl, index) => (
                <img key={index} className="aspect-video block h-auto max-h-full w-full  rounded-md  object-cover shadow" src={imageUrl} alt="gallery item" />
              ))}
            </GalleryCol>
            <GalleryCol yRange={["-10%", "2%"]} className="-mt-2">
              {IMAGES_3.map((imageUrl, index) => (
                <img key={index} className="aspect-video block h-auto max-h-full w-full  rounded-md  object-cover shadow" src={imageUrl} alt="gallery item" />
              ))}
            </GalleryCol>
          </GalleryContainer>
        </ContainerSticky>
      </ContainerScroll>
    </div>
  )
}
~~~~

## contacto: contact-page

Fuente: https://21st.dev/@efferd/components/contact-page
Deps npm: `lucide-react`; shadcn `button`.
Nota: datos de contacto y redes son placeholder; reemplazar por los del cliente. Iconos de marca (`GithubIcon`, etc.) están deprecados en lucide recientes: revisar.

~~~~tsx
// contact-page.tsx
import React from 'react';
import { cn } from '@/lib/utils';
import {
    Check,
    Copy,
    LucideIcon,
    Mail,
    MapPin,
    Phone,
    GithubIcon,
    TwitterIcon,
    LinkedinIcon,
    InstagramIcon,
} from 'lucide-react';
import { Button, ButtonProps } from '@/components/ui/button';

const APP_EMAIL = 'mail@example.com';
const APP_PHONE = '+92 300 1234567';
const APP_PHONE_2 = '+92 321 9876543';

export function ContactPage() {
    const socialLinks = [
        { icon: GithubIcon, href: 'https://github.com/sshahaider', label: 'GitHub' },
        { icon: TwitterIcon, href: 'https://twitter.com/sshahaider', label: 'Twitter' },
        { icon: LinkedinIcon, href: 'https://linkedin.com/in/sshahaider', label: 'LinkedIn' },
        { icon: InstagramIcon, href: 'https://instagram.com/sshahaider', label: 'Instagram' },
    ];

    return (
        <div className="min-h-screen w-full">
            <div className="mx-auto h-full max-w-6xl lg:border-x">
                <div
                    aria-hidden
                    className="absolute inset-0 isolate -z-10 opacity-80 contain-strict"
                >
                    <div className="bg-[radial-gradient(68.54%_68.72%_at_55.02%_31.46%,--theme(--color-foreground/.06)_0,hsla(0,0%,55%,.02)_50%,--theme(--color-foreground/.01)_80%)] absolute top-0 left-0 h-320 w-140 -translate-y-87.5 -rotate-45 rounded-full" />
                    <div className="bg-[radial-gradient(50%_50%_at_50%_50%,--theme(--color-foreground/.04)_0,--theme(--color-foreground/.01)_80%,transparent_100%)] absolute top-0 left-0 h-320 w-60 [translate:5%_-50%] -rotate-45 rounded-full" />
                    <div className="bg-[radial-gradient(50%_50%_at_50%_50%,--theme(--color-foreground/.04)_0,--theme(--color-foreground/.01)_80%,transparent_100%)] absolute top-0 left-0 h-320 w-60 -translate-y-87.5 -rotate-45 rounded-full" />
                </div>
                <div className="flex grow flex-col justify-center px-4 md:px-6 pt-32 pb-16">
                    <h1 className=" text-4xl font-bold md:text-5xl">
                        Contact Us
                    </h1>
                    <p className="text-muted-foreground mb-5 text-base">
                        Contact the support team at Asme.
                    </p>
                </div>
                <BorderSeparator />
                <div className="grid md:grid-cols-3">
                    <Box icon={Mail} title="Email" description="We respond to all emails within 24 hours.">
                        <a href={`mailto:${APP_EMAIL}`} className="font-mono text-base font-medium tracking-wide hover:underline">
                            {APP_EMAIL}
                        </a>
                        <CopyButton className="size-6" test={APP_EMAIL} />
                    </Box>
                    <Box icon={MapPin} title="Office" description="Drop by our office for a chat.">
                        <span className="font-mono text-base font-medium tracking-wide">
                            Office # 100, 101 Second Floor Kohinoor 1, Faisalabad, Pakistan
                        </span>
                    </Box>
                    <Box
                        icon={Phone}
                        title="Phone"
                        description="We're available Mon-Fri, 9am-5pm."
                        className="border-b-0 md:border-r-0"
                    >
                        <div>
                            <div className="flex items-center gap-x-2">
                                <a href={`tel:${APP_PHONE}`} className="block font-mono text-base font-medium tracking-wide hover:underline">
                                    {APP_PHONE}
                                </a>
                                <CopyButton className="size-6" test="+923207376123" />
                            </div>
                            <div className="flex items-center gap-x-2">
                                <a href={`tel:${APP_PHONE_2}`} className="block font-mono text-base font-medium tracking-wide hover:underline">
                                    {APP_PHONE_2}
                                </a>
                                <CopyButton className="size-6" test="+923045771644" />
                            </div>
                        </div>
                    </Box>
                </div>
                <BorderSeparator />
                <div className="relative flex h-full min-h-[320px] items-center justify-center">
                    <div
                        className={cn(
                            'z--10 absolute inset-0 size-full',
                            'bg-[radial-gradient(color-mix(in_oklab,var(--foreground)30%,transparent)_1px,transparent_1px)]',
                            'bg-[size:32px_32px]',
                            '[mask-image:radial-gradient(ellipse_at_center,var(--background)_30%,transparent)]',
                        )}
                    />
                    <div className="relative z-1 space-y-6">
                        <h2 className="text-center text-3xl font-bold md:text-4xl">Find us online</h2>
                        <div className="flex flex-wrap items-center gap-4">
                            {socialLinks.map((link) => (
                                <a
                                    key={link.label}
                                    href={link.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="bg-muted/50 hover:bg-accent flex items-center gap-x-2 rounded-full border px-4 py-2"
                                >
                                    <link.icon className="size-4" />
                                    <span className="font-mono text-sm font-medium tracking-wide">{link.label}</span>
                                </a>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function BorderSeparator() {
    return <div className="absolute inset-x-0 h-px w-full border-b" />;
}

type ContactBox = React.ComponentProps<'div'> & {
    icon: LucideIcon;
    title: string;
    description: string;
};

function Box({ title, description, className, children, ...props }: ContactBox) {
    return (
        <div className={cn('flex flex-col justify-between border-b md:border-r md:border-b-0', className)}>
            <div className="bg-muted/40 flex items-center gap-x-3 border-b p-4">
                <props.icon className="text-muted-foreground size-5" strokeWidth={1} />
                <h2 className="font-heading text-lg font-medium tracking-wider">{title}</h2>
            </div>
            <div className="flex items-center gap-x-2 p-4 py-12">{children}</div>
            <div className="border-t p-4">
                <p className="text-muted-foreground text-sm">{description}</p>
            </div>
        </div>
    );
}

type CopyButtonProps = ButtonProps & { test: string };

function CopyButton({ className, variant = 'ghost', size = 'icon', test, ...props }: CopyButtonProps) {
    const [copied, setCopied] = React.useState<boolean>(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(test);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch (err) {
            console.error('Failed to copy text: ', err);
        }
    };

    return (
        <Button
            variant={variant}
            size={size}
            className={cn('disabled:opacity-100', className)}
            onClick={handleCopy}
            aria-label={copied ? 'Copied' : 'Copy to clipboard'}
            disabled={copied || props.disabled}
            {...props}
        >
            <div className={cn('transition-all', copied ? 'scale-100 opacity-100' : 'scale-0 opacity-0')}>
                <Check className="size-3.5 stroke-emerald-500" aria-hidden="true" />
            </div>
            <div className={cn('absolute transition-all', copied ? 'scale-0 opacity-0' : 'scale-100 opacity-100')}>
                <Copy aria-hidden="true" className="size-3.5" />
            </div>
        </Button>
    );
}
~~~~

Demo: `export default function DemoOne() { return <ContactPage />; }`
