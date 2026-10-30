import type { DemoContent } from "@/lib/demos/content";
import { telHref, whatsappHref } from "@/lib/demos/content";

/** Acción principal: WhatsApp si hay número válido; si no, llamar. */
export function ctaOf(c: DemoContent): { href: string | null; external: boolean; label: string } {
  const wa = whatsappHref(c.whatsapp, `Hola, vi la propuesta de sitio de ${c.businessName}.`);
  if (wa) return { href: wa, external: true, label: c.ctaLabel };
  return { href: telHref(c.phone), external: false, label: c.ctaLabel };
}
