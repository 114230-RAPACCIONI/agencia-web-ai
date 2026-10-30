/** Contenido de una demo (se guarda en `demos.content`). Todo es texto plano: React lo escapa. */
export type DemoService = { name: string; description: string };

export type DemoContent = {
  /** El admin confirmó que el contenido es verídico; sin esto no se pide aprobación. */
  reviewed: boolean;
  businessName: string;
  tagline: string;
  about: string;
  services: DemoService[];
  hours: string;
  phone: string;
  /** Solo dígitos con código de país (ej. 5491155551234). Si falta, el botón principal es llamar. */
  whatsapp: string;
  address: string;
  ctaLabel: string;
};

const MAX = {
  short: 120,
  long: 800,
  services: 12,
  hours: 300,
  phone: 30,
  address: 200,
} as const;

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** Solo dígitos, entre 8 y 15 (E.164); cualquier otra cosa se descarta. */
function whatsappDigits(value: unknown): string {
  const d = typeof value === "string" ? value.replace(/\D/g, "") : "";
  return d.length >= 8 && d.length <= 15 ? d : "";
}

/** Normaliza cualquier JSON de la base o del formulario a un DemoContent seguro. */
export function parseDemoContent(raw: unknown): DemoContent {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const services = Array.isArray(o.services) ? o.services : [];
  return {
    reviewed: o.reviewed === true,
    businessName: text(o.businessName, MAX.short),
    tagline: text(o.tagline, MAX.short),
    about: text(o.about, MAX.long),
    services: services
      .slice(0, MAX.services)
      .map((s) => {
        const r = (s && typeof s === "object" ? s : {}) as Record<string, unknown>;
        return { name: text(r.name, MAX.short), description: text(r.description, MAX.long) };
      })
      .filter((s) => s.name),
    hours: text(o.hours, MAX.hours),
    phone: text(o.phone, MAX.phone),
    whatsapp: whatsappDigits(o.whatsapp),
    address: text(o.address, MAX.address),
    ctaLabel: text(o.ctaLabel, 40) || "Contactar",
  };
}

/** "Nombre: descripción" por línea -> servicios. */
export function parseServicesText(input: string): DemoService[] {
  return input
    .split("\n")
    .map((line) => {
      const i = line.indexOf(":");
      return i === -1
        ? { name: line.trim(), description: "" }
        : { name: line.slice(0, i).trim(), description: line.slice(i + 1).trim() };
    })
    .filter((s) => s.name)
    .slice(0, MAX.services);
}

export function servicesToText(services: DemoService[]): string {
  return services
    .map((s) => (s.description ? `${s.name}: ${s.description}` : s.name))
    .join("\n");
}

/** Solo dígitos y "+" para armar un link tel:. Devuelve null si no hay teléfono usable. */
export function telHref(phone: string): string | null {
  const digits = phone.replace(/[^\d+]/g, "");
  return digits.replace(/\D/g, "").length >= 6 ? `tel:${digits}` : null;
}

/** Link de WhatsApp con mensaje inicial. Devuelve null si no hay número usable. */
export function whatsappHref(whatsapp: string, message: string): string | null {
  const d = whatsapp.replace(/\D/g, "");
  return d.length >= 8 ? `https://wa.me/${d}?text=${encodeURIComponent(message)}` : null;
}
