import { createHash } from "node:crypto";

export const LINK_MARK = "{{LINK}}";
export const CHANNELS = ["whatsapp", "email"] as const;
export type Channel = (typeof CHANNELS)[number];

export function isChannel(v: string): v is Channel {
  return (CHANNELS as readonly string[]).includes(v);
}

type LeadForMessage = { business_name: string; category?: string | null };

export const VARIANTS = ["directo", "pregunta", "observacion"] as const;
export type Variant = (typeof VARIANTS)[number];

export function isVariant(v: unknown): v is Variant {
  return typeof v === "string" && (VARIANTS as readonly string[]).includes(v);
}

/** Versión con menos primeros contactos redactados; en empate, la primera de la lista. Reparte parejo para poder comparar. */
export function nextVariant(used: (string | null)[]): Variant {
  const counts = new Map<Variant, number>(VARIANTS.map((v) => [v, 0]));
  for (const u of used) if (isVariant(u)) counts.set(u, (counts.get(u) ?? 0) + 1);
  return VARIANTS.reduce((best, v) => ((counts.get(v) ?? 0) < (counts.get(best) ?? 0) ? v : best));
}

/**
 * Primer contacto: se identifica, dice el motivo y ofrece la baja. El link va como marcador. Las 3 versiones
 * difieren solo en el gancho; el ángulo (una línea sobre su web, verificada) se suma igual en cualquiera.
 */
export function defaultBody(
  lead: LeadForMessage,
  channel: Channel,
  sender: string,
  variant: Variant = "directo",
  angle?: string | null,
): string {
  const who = sender.trim() || "[TU NOMBRE]";
  const hook: Record<Variant, string[]> = {
    directo: [
      `Hola, ¿cómo están? Soy ${who}, hago páginas web para negocios locales.`,
      `Vi ${lead.business_name} y les armé una propuesta de sitio, sin compromiso, para que la vean: ${LINK_MARK}`,
    ],
    pregunta: [
      `Hola, ¿cómo están? Soy ${who}. ¿${lead.business_name} tiene una página web donde sus clientes los encuentren?`,
      `Hago páginas para negocios locales y les dejé una propuesta armada, sin compromiso: ${LINK_MARK}`,
    ],
    observacion: [
      `Hola, ¿cómo están? Soy ${who}, hago páginas web para negocios locales.`,
      `Buscando ${lead.business_name} vi que se puede mejorar cómo aparecen en internet. Armé una propuesta de sitio, sin compromiso: ${LINK_MARK}`,
    ],
  };
  const lines = [
    hook[variant][0],
    ...(angle ? [angle] : []),
    ...hook[variant].slice(1),
    "Si les interesa, me escriben por acá. Si no, avisenme y no les escribo más.",
  ];
  return channel === "email" ? lines.join("\n\n") : lines.join("\n");
}

/** Hay datos sin completar (marcadores entre corchetes) o falta el link. */
export function bodyProblem(body: string): string | null {
  if (!body.includes(LINK_MARK)) return `El mensaje tiene que incluir ${LINK_MARK}.`;
  if (/\[[A-ZÁÉÍÓÚÑ ]{3,}\]/.test(body)) return "Completá los datos entre corchetes antes de pedir la aprobación.";
  if (body.length > 1200) return "El mensaje es demasiado largo.";
  return null;
}

export function fillLink(body: string, link: string): string {
  return body.split(LINK_MARK).join(link);
}

export function normalizeContact(kind: "phone" | "email", value: string): string {
  return kind === "phone" ? value.replace(/\D/g, "") : value.trim().toLowerCase();
}

/** Hash con pepper de servidor: la lista de bajas no guarda contactos en claro. */
export function contactHash(kind: "phone" | "email", value: string, pepper: string): string {
  return createHash("sha256")
    .update(`${pepper}|${kind}|${normalizeContact(kind, value)}`)
    .digest("hex");
}

export function sendHref(channel: Channel, to: string, text: string, subject: string): string | null {
  if (channel === "whatsapp") {
    const d = to.replace(/\D/g, "");
    return d.length >= 8 ? `https://wa.me/${d}?text=${encodeURIComponent(text)}` : null;
  }
  const email = to.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}
