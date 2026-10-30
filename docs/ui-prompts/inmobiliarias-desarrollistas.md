# inmobiliarias-desarrollistas

> Referencias de 21st.dev. Ver `README.md` para reglas de adaptación. Boilerplate shadcn omitido.

## hero: hero-04 (Editorial Collage Hero)

Fuente: https://21st.dev/@felipemenezes098/components/hero-04
Deps npm: `motion` (→ `framer-motion`), `react-wrap-balancer`; shadcn `button`.
**Incompleto:** importa `@/components/ui/hero-04-utils/cta` y `@/components/ui/hero-04-utils/art-collage`, que el prompt no incluye. Reescribir ambos (CTA con `ctaEnabled/text/link/variant/size`; collage de 2 imágenes superpuestas).
Nota: ya respeta `useReducedMotion`; variants con blur+y, stagger 0.1.

~~~~tsx
// hero-04.tsx
'use client'

import * as React from 'react'
import { motion, useReducedMotion, type Variants } from 'motion/react'
import Balancer from 'react-wrap-balancer'

import { cn } from '@/lib/utils'

import { Cta, type CtaProps } from '@/components/ui/hero-04-utils/cta'
import { ArtCollage } from '@/components/ui/hero-04-utils/art-collage'

export interface Hero04Props {
  title: string
  washImage?: string
  titleLine2?: string
  description: string
  primaryImage: string
  secondaryImage: string
  primaryAlt?: string
  secondaryAlt?: string
  animation?: 'none' | 'subtle'
  primaryCTA: CtaProps
  secondaryCTA?: CtaProps
  variant?: 'standard' | 'compact'
}

const variantStyles = {
  standard: {
    section: 'py-20 sm:py-28',
    title: 'text-3xl sm:text-4xl md:text-5xl',
    description: 'max-w-md text-sm sm:text-base',
    header: 'gap-5',
    grid: 'gap-12 lg:gap-16',
  },
  compact: {
    section: 'py-14 sm:py-20',
    title: 'text-2xl sm:text-3xl md:text-4xl',
    description: 'max-w-sm text-sm',
    header: 'gap-4',
    grid: 'gap-10 lg:gap-12',
  },
} as const

const container: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
}

const item: Variants = {
  hidden: { opacity: 0, y: 12, filter: 'blur(6px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
}

const mediaItem: Variants = {
  hidden: { opacity: 0, y: 24, filter: 'blur(8px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
}

function Reveal({
  active,
  variants,
  className,
  children,
}: Readonly<{
  active: boolean
  variants?: Variants
  className?: string
  children: React.ReactNode
}>) {
  if (!active) return <div className={className}>{children}</div>

  return (
    <motion.div variants={variants ?? item} className={className}>
      {children}
    </motion.div>
  )
}

export function Hero04({
  title,
  titleLine2,
  description,
  washImage,
  primaryImage,
  secondaryImage,
  primaryAlt = '',
  secondaryAlt = '',
  animation = 'none',
  primaryCTA,
  secondaryCTA,
  variant = 'standard',
}: Readonly<Hero04Props>) {
  const reduce = useReducedMotion()
  const animate = animation === 'subtle' && !reduce
  const vs = variantStyles[variant]

  const backgroundElement = washImage && (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-0 aspect-2/3 mask-radial-[75%_100%] mask-radial-from-45% mask-radial-to-75% mask-radial-at-top opacity-75 blur-xl md:aspect-square lg:aspect-video dark:opacity-5"
    >
      <img src={washImage} alt="" className="h-full w-full object-cover object-top" />
    </div>
  )

  const titleElement = title && (
    <h1 className={cn('text-foreground font-serif font-normal tracking-tight text-balance', vs.title)}>
      <Balancer>{title}</Balancer>
      {titleLine2 && (
        <>
          <br />
          <Balancer>{titleLine2}</Balancer>
        </>
      )}
    </h1>
  )

  const descriptionElement = description && (
    <p className={cn('text-muted-foreground', vs.description)}>
      <Balancer>{description}</Balancer>
    </p>
  )

  const ctasElement = (primaryCTA?.ctaEnabled || secondaryCTA?.ctaEnabled) && (
    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-3">
      {primaryCTA?.ctaEnabled && <Cta cta={primaryCTA} />}
      {secondaryCTA?.ctaEnabled && (
        <Cta cta={{ ...secondaryCTA, variant: secondaryCTA.variant ?? 'link' }} />
      )}
    </div>
  )

  const mediaElement = (
    <ArtCollage
      primaryImage={primaryImage}
      secondaryImage={secondaryImage}
      primaryAlt={primaryAlt}
      secondaryAlt={secondaryAlt}
    />
  )

  return (
    <section className="bg-background relative isolate w-full overflow-hidden">
      {backgroundElement}

      <motion.div
        className={cn(
          'relative z-10 mx-auto grid max-w-6xl grid-cols-1 items-center px-6 lg:grid-cols-2',
          vs.section,
          vs.grid,
        )}
        variants={animate ? container : undefined}
        initial={animate ? 'hidden' : false}
        whileInView={animate ? 'visible' : undefined}
        viewport={{ once: true, margin: '-80px' }}
      >
        <Reveal active={animate} className={cn('flex flex-col items-start', vs.header)}>
          {titleElement}
          {descriptionElement}
          {ctasElement}
        </Reveal>

        <Reveal active={animate} variants={mediaItem} className="w-full">
          {mediaElement}
        </Reveal>
      </motion.div>
    </section>
  )
}

export default Hero04;
~~~~

~~~~tsx
// demo.tsx
import { Hero04, type Hero04Props } from '@/components/ui/hero-04'

const values = {
  title: 'A gallery for the work',
  titleLine2: 'you are proud of.',
  description: 'Collect, arrange, and publish your art in a space that feels like a studio, not a spreadsheet.',
  washImage: '<url>',
  primaryImage: '<url>',
  secondaryImage: '<url>',
  primaryAlt: 'Featured artwork',
  secondaryAlt: 'Abstract artwork',
  animation: 'subtle',
  primaryCTA: { ctaEnabled: true, text: 'Start your gallery', link: '', variant: 'default', size: 'default' },
  secondaryCTA: { ctaEnabled: true, text: 'See examples', link: '', variant: 'link' },
} satisfies Hero04Props

export default function Hero04Demo() {
  return <Hero04 {...values} />
}
~~~~

## catálogo: image-gallery

Fuente: https://21st.dev/@prebuiltui/components/image-gallery/image-grid-gallery
Deps npm: ninguna. Muy básico (hover overlay + acordeón de anchos). Para propiedades hace falta card con precio, m², ubicación y filtros: usar solo como base visual.
Nota: carga Poppins vía `@import` de Google Fonts y `* { font-family }` global: **no usar**, rompe el design system.

~~~~tsx
// image-gallery.tsx (variante acordeón)
import { cn } from "@/lib/utils";
import { useState } from "react";

export default function Example() {
  return (
    <section className="w-full flex flex-col items-center justify-start py-12">
      <div className="max-w-3xl text-center px-4">
        <h1 className="text-3xl font-semibold">Our Latest Creations</h1>
        <p className="text-sm text-slate-500 mt-2">
          A visual collection of our most recent works – each piece crafted
          with intention, emotion, and style.
        </p>
      </div>

      <div className="flex items-center gap-2 h-[400px] w-full max-w-5xl mt-10 px-4">
        {[ /* 6 urls */ ].map((src, idx) => (
          <div
            key={idx}
            className="relative group flex-grow transition-all w-56 rounded-lg overflow-hidden h-[400px] duration-500 hover:w-full"
          >
            <img className="h-full w-full object-cover object-center" src={src} alt={`image-${idx}`} />
          </div>
        ))}
      </div>
    </section>
  );
}
~~~~

~~~~tsx
// demo.tsx (grilla con overlay en hover)
import React from "react";

export default function Example() {
  const images = [ /* 6 urls */ ];

  return (
    <section className="w-full flex flex-col items-center py-12">
      <div className="max-w-3xl text-center px-4">
        <h1 className="text-3xl font-semibold">Our Latest Creations</h1>
        <p className="text-sm text-slate-500 mt-2">
          A visual collection of our most recent works – each piece crafted
          with intention, emotion, and style.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center mt-12 gap-4 max-w-5xl mx-auto">
        {images.map((src, idx) => (
          <div key={idx} className="relative group rounded-lg overflow-hidden">
            <img src={src} alt={`image-${idx}`} className="size-56 object-cover object-top" />
            <div className="absolute inset-0 flex flex-col justify-end p-4 text-white bg-black/50 opacity-0 group-hover:opacity-100 transition-all duration-300">
              <h1 className="text-xl font-medium">Image Title</h1>
              <a href="#" className="flex items-center gap-1 text-sm text-white/70">
                Show More
                {/* svg flecha externa 16x16 */}
              </a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
~~~~

## contacto: contact-01

Fuente: https://21st.dev/@ln-dev7/components/contact-01
Deps npm: `lucide-react`; shadcn `button`, `input`.
Nota: formulario sin handler ni validación; en el proyecto el envío debe pasar por server action con validación (zod), rate-limit y sin exponer claves.

~~~~tsx
// contact-01.tsx
import { ArrowRight, Clock, Mail, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Contact01() {
  return (
    <section className="bg-background py-20 sm:py-28">
      <div className="mx-auto max-w-2xl px-6 sm:px-10">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="grid size-10 place-items-center rounded-full bg-foreground/5 text-foreground">
            <Mail className="size-5" />
          </span>
          <h2 className="font-semibold text-3xl tracking-tight sm:text-4xl">Get in touch</h2>
          <p className="max-w-md text-balance text-muted-foreground">
            Drop us a note and we&apos;ll get back within one business day.
          </p>
        </div>

        <form className="mt-10 flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm shadow-black/5 sm:p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" id="c1-name" placeholder="Ada Lovelace" />
            <Field label="Email" id="c1-email" placeholder="you@company.com" type="email" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="c1-msg" className="text-sm font-medium text-foreground">How can we help?</label>
            <textarea
              id="c1-msg"
              rows={5}
              placeholder="Tell us a bit about your project."
              className="flex w-full rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/15"
            />
          </div>
          <Button type="submit" size="lg" className="h-11 w-full rounded-lg">
            Send message
            <ArrowRight />
          </Button>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><Clock className="size-3" />Replies in &lt; 24h, business days</span>
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-3 text-emerald-500" />We never share your message</span>
          </div>
        </form>
      </div>
    </section>
  );
}

function Field({ label, id, type = "text", placeholder }: { label: string; id: string; type?: string; placeholder?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">{label}</label>
      <Input id={id} type={type} placeholder={placeholder} className="h-11" />
    </div>
  );
}
~~~~

Demo: `export default function Contact01Demo() { return <Contact01 />; }`
