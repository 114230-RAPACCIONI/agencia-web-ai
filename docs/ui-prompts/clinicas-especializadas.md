# clinicas-especializadas

> Referencias de 21st.dev. Ver `README.md` para reglas de adaptación. Boilerplate shadcn omitido.
> Clínicas: no inventar tratamientos, precios, matrículas ni testimonios. Turnos reales solo con integración aprobada.

## hero: hero-01 (agency hero)

Fuente: https://21st.dev/@shadcnspace/components/hero-01
Deps npm: `@radix-ui/react-slot`, `class-variance-authority`, `lucide-react`, `@radix-ui/react-dialog`, `@radix-ui/react-label`, `@radix-ui/react-icons`, `@radix-ui/react-navigation-menu`; shadcn `button`, `sheet`, `input`, `label`, `navigation-menu`.
**Incompleto:** el prompt solo trae el archivo compositor. Faltan `hero-01-utils/hero`, `hero-01-utils/header` y `hero-01-utils/brand-slider` (tipos `AvatarList`, `NavigationSection`, `BrandList`). Hay que copiar los prompts de esos utils o reescribirlos. El slider de marcas ("trusted by") no aplica a una clínica sin clientes reales: quitarlo.

~~~~tsx
// hero-01.tsx
import HeroSection from "@/components/ui/hero-01-utils/hero";
import type { NavigationSection } from "@/components/ui/hero-01-utils/header";
import Header from "@/components/ui/hero-01-utils/header";
import BrandSlider, { BrandList } from "@/components/ui/hero-01-utils/brand-slider";
import type { AvatarList } from "@/components/ui/hero-01-utils/hero";

export default function AgencyHeroSection() {
  const avatarList: AvatarList[] = [ /* 4 { image } */ ];

  const navigationData: NavigationSection[] = [
    { title: "Home", href: "#", isActive: true },
    { title: "About us", href: "#" },
    { title: "Services", href: "#" },
    { title: "Team", href: "#" },
    { title: "Pricing", href: "#" },
    { title: "Awards", href: "#" },
  ];

  const brandList: BrandList[] = [ /* 5 { image, lightimg, name } */ ];

  return (
    <div className="relative">
      <Header navigationData={navigationData} />
      <main>
        <HeroSection avatarList={avatarList} />
        <BrandSlider brandList={brandList} />
      </main>
    </div>
  );
}
~~~~

Demo: `export default function HeroOneDemo() { return <HeroOne />; }`

## servicios: features-2

Fuente: https://21st.dev/@meschacirung/components/features-2
Deps npm: `lucide-react`; shadcn `card`.
Nota: 3 cards con decorador de grilla; sin animación. Sumar entrada con framer-motion (`whileInView`, opacity/y, <300ms) y reduced-motion.

~~~~tsx
// features-2.tsx
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Settings2, Sparkles, Zap } from 'lucide-react'
import { ReactNode } from 'react'

export function Features() {
    return (
        <section className="py-16 md:py-32">
            <div className="@container mx-auto max-w-5xl px-6">
                <div className="text-center">
                    <h2 className="text-balance text-4xl font-semibold lg:text-5xl">Built to cover your needs</h2>
                    <p className="mt-4">Libero sapiente aliquam quibusdam aspernatur, praesentium iusto repellendus.</p>
                </div>
                <div className="@min-4xl:max-w-full @min-4xl:grid-cols-3 mx-auto mt-8 grid max-w-sm gap-6 *:text-center md:mt-16">
                    <Card className="group border-0 bg-muted shadow-none">
                        <CardHeader className="pb-3">
                            <CardDecorator><Zap className="size-6" aria-hidden /></CardDecorator>
                            <h3 className="mt-6 font-medium">Customizable</h3>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm">Extensive customization options, allowing you to tailor every aspect to meet your specific needs.</p>
                        </CardContent>
                    </Card>

                    <Card className="group border-0 bg-muted shadow-none">
                        <CardHeader className="pb-3">
                            <CardDecorator><Settings2 className="size-6" aria-hidden /></CardDecorator>
                            <h3 className="mt-6 font-medium">You have full control</h3>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm">From design elements to functionality, you have complete control to create a unique and personalized experience.</p>
                        </CardContent>
                    </Card>

                    <Card className="group border-0 bg-muted shadow-none">
                        <CardHeader className="pb-3">
                            <CardDecorator><Sparkles className="size-6" aria-hidden /></CardDecorator>
                            <h3 className="mt-6 font-medium">Powered By AI</h3>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm">Elements to functionality, you have complete control to create a unique experience.</p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </section>
    )
}

const CardDecorator = ({ children }: { children: ReactNode }) => (
    <div aria-hidden className="relative mx-auto size-36 [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,#000_70%,transparent_100%)]">
        <div className="absolute inset-0 [--border:black] dark:[--border:white] bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:24px_24px] opacity-10"/>
        <div className="bg-background absolute inset-0 m-auto flex size-12 items-center justify-center border-t border-l">{children}</div>
    </div>
)
~~~~

Demo: `export const Demo = () => <Features />` (import desde `@/components/blocks/features-2`).

## contacto: contact-card

Fuente: https://21st.dev/@efferd/components/contact-card
Deps npm: `lucide-react`, `@radix-ui/react-slot`, `class-variance-authority`, `@radix-ui/react-label`; shadcn `button`, `input`, `label`, `textarea`.
Nota: demo con `type="phone"` (inválido, usar `tel`). Formulario sin handler: server action con validación.

~~~~tsx
// contact-card.tsx
import React from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon, PlusIcon } from 'lucide-react';

type ContactInfoProps = React.ComponentProps<'div'> & {
    icon: LucideIcon;
    label: string;
    value: string;
};

type ContactCardProps = React.ComponentProps<'div'> & {
    title?: string;
    description?: string;
    contactInfo?: ContactInfoProps[];
    formSectionClassName?: string;
};

export function ContactCard({
    title = 'Contact With Us',
    description = 'If you have any questions regarding our Services or need help, please fill out the form here. We do our best to respond within 1 business day.',
    contactInfo,
    className,
    formSectionClassName,
    children,
    ...props
}: ContactCardProps) {
    return (
        <div
            className={cn('bg-card border relative grid h-full w-full shadow md:grid-cols-2 lg:grid-cols-3', className)}
            {...props}
        >
            <PlusIcon className="absolute -top-3 -left-3 h-6 w-6" />
            <PlusIcon className="absolute -top-3 -right-3 h-6 w-6" />
            <PlusIcon className="absolute -bottom-3 -left-3 h-6 w-6" />
            <PlusIcon className="absolute -right-3 -bottom-3 h-6 w-6" />
            <div className="flex flex-col justify-between lg:col-span-2">
                <div className="relative h-full space-y-4 px-4 py-8 md:p-8">
                    <h1 className="text-3xl font-bold md:text-4xl lg:text-5xl">{title}</h1>
                    <p className="text-muted-foreground max-w-xl text-sm md:text-base lg:text-lg">{description}</p>
                    <div className="grid gap-4 md:grid md:grid-cols-2 lg:grid-cols-3">
                        {contactInfo?.map((info, index) => (
                            <ContactInfo key={index} {...info} />
                        ))}
                    </div>
                </div>
            </div>
            <div
                className={cn(
                    'bg-muted/40 flex h-full w-full items-center border-t p-5 md:col-span-1 md:border-t-0 md:border-l',
                    formSectionClassName,
                )}
            >
                {children}
            </div>
        </div>
    );
}

function ContactInfo({ icon: Icon, label, value, className, ...props }: ContactInfoProps) {
    return (
        <div className={cn('flex items-center gap-3 py-3', className)} {...props}>
            <div className="bg-muted/40 rounded-lg p-3">
                <Icon className="h-5 w-5" />
            </div>
            <div>
                <p className="font-medium">{label}</p>
                <p className="text-muted-foreground text-xs">{value}</p>
            </div>
        </div>
    );
}
~~~~

~~~~tsx
// demo.tsx
import { ContactCard } from "@/components/ui/contact-card";
import { MailIcon, PhoneIcon, MapPinIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export default function DefaultDemo() {
    return (
        <main className="relative flex size-full min-h-screen w-full items-center justify-center p-4">
            <div className="mx-auto max-w-5xl">
                <ContactCard
                    title="Get in touch"
                    description="If you have any questions regarding our Services or need help, please fill out the form here. We do our best to respond within 1 business day."
                    contactInfo={[
                        { icon: MailIcon, label: 'Email', value: 'contact@21st.dev' },
                        { icon: PhoneIcon, label: 'Phone', value: '+92 312 1234567' },
                        { icon: MapPinIcon, label: 'Address', value: 'Faisalabad, Pakistan', className: 'col-span-2' },
                    ]}
                >
                    <form action="" className="w-full space-y-4">
                        <div className="flex flex-col gap-2"><Label>Name</Label><Input type="text" /></div>
                        <div className="flex flex-col gap-2"><Label>Email</Label><Input type="email" /></div>
                        <div className="flex flex-col gap-2"><Label>Phone</Label><Input type="phone" /></div>
                        <div className="flex flex-col gap-2"><Label>Message</Label><Textarea /></div>
                        <Button className="w-full" type="button">Submit</Button>
                    </form>
                </ContactCard>
            </div>
        </main>
    );
}
~~~~
