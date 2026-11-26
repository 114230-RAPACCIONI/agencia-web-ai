import type { DemoContent } from "./content";

type LeadSeed = {
  business_name: string;
  category: string | null;
  city: string | null;
  phone: string | null;
  address: string | null;
};

type Template = {
  id: string;
  label: string;
  /** Rubros (en minúsculas) que usan esta plantilla. */
  categories: string[];
  /** Servicios genéricos del rubro: son un punto de partida a revisar, no datos del negocio. */
  sampleServices: string[];
};

export const TEMPLATES: Template[] = [
  {
    id: "taller",
    label: "Taller mecánico",
    categories: ["taller mecánico", "taller mecanico", "mecánico", "mecanico"],
    sampleServices: [
      "Service y mantenimiento",
      "Frenos",
      "Suspensión y dirección",
      "Diagnóstico",
    ],
  },
  {
    id: "barberia",
    label: "Barbería",
    categories: ["barbería", "barberia"],
    sampleServices: ["Corte", "Barba", "Corte + barba", "Perfilado"],
  },
  {
    id: "peluqueria",
    label: "Peluquería",
    categories: ["peluquería", "peluqueria", "peluquería y barbería"],
    sampleServices: ["Corte", "Color", "Peinado", "Tratamientos"],
  },
  {
    id: "constructora",
    label: "Constructora y arquitectura",
    categories: ["constructora", "arquitectura", "estudio de arquitectura", "arquitecto"],
    sampleServices: ["Proyecto", "Dirección de obra", "Obra nueva", "Remodelaciones"],
  },
  {
    id: "inmobiliaria",
    label: "Inmobiliaria",
    categories: ["inmobiliaria", "desarrollista"],
    sampleServices: ["Comprar", "Alquilar", "Vender", "Tasaciones"],
  },
  {
    id: "clinica",
    label: "Clínica especializada",
    categories: ["clínica", "clinica", "centro médico", "consultorio"],
    sampleServices: ["Consultas", "Diagnóstico", "Tratamientos", "Rehabilitación"],
  },
  {
    id: "hotel",
    label: "Hotel",
    categories: ["hotel", "alojamiento", "hostel"],
    sampleServices: ["Habitaciones", "Desayuno", "Recepción", "Estacionamiento"],
  },
  {
    id: "industrial",
    label: "Industria y mayorista",
    categories: ["industria", "industrial", "mayorista", "maderera", "aserradero"],
    sampleServices: ["Fabricación", "Venta mayorista", "Medidas a pedido", "Entregas"],
  },
  {
    id: "b2b",
    label: "Servicios para empresas",
    categories: ["servicios b2b", "agencia", "producción de eventos", "consultora"],
    sampleServices: ["Servicio", "Producción", "Asesoramiento", "Soporte"],
  },
  {
    id: "electrica",
    label: "Energía y reformas",
    categories: ["electricidad", "iluminación", "soluciones eléctricas", "reformas", "energía"],
    sampleServices: ["Iluminación", "Instalaciones", "Reformas", "Mantenimiento"],
  },
  {
    id: "marca",
    label: "Marca de productos",
    categories: ["marca", "productos", "regalería", "decoración"],
    sampleServices: ["Línea 1", "Línea 2", "Línea 3", "Línea 4"],
  },
  {
    id: "cafeteria",
    label: "Cafetería",
    categories: ["cafetería", "cafeteria", "café", "cafe", "confitería", "confiteria"],
    sampleServices: ["Café de especialidad", "Desayunos y meriendas", "Pastelería", "Para llevar"],
  },
  {
    id: "pilates",
    label: "Estudio de pilates",
    categories: ["pilates", "estudio de pilates", "yoga", "estudio de yoga", "gimnasio", "bienestar"],
    sampleServices: ["Clases grupales", "Clases individuales", "Reformer y equipos", "Colchoneta"],
  },
];

/** Minúsculas, sin tildes ni signos, espacios simples: "Peluquería, unisex" → "peluqueria unisex". */
function norm(v: string): string {
  return v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Plantilla del rubro: primero coincidencia exacta con un alias; si no, el alias más largo que aparezca
 * como palabra(s) completas dentro del rubro ("Cafetería y pastelería" → cafetería). Nunca elige por parecido vago.
 */
export function templateForCategory(category: string | null): Template | null {
  const c = category ? norm(category) : "";
  if (!c) return null;
  for (const t of TEMPLATES) if (t.categories.some((a) => norm(a) === c)) return t;
  let best: { t: Template; len: number } | null = null;
  for (const t of TEMPLATES) {
    for (const a of t.categories) {
      const n = norm(a);
      if (n.length >= 4 && ` ${c} `.includes(` ${n} `) && (!best || n.length > best.len)) best = { t, len: n.length };
    }
  }
  return best?.t ?? null;
}

/** Rubros con plantilla, para sugerir al cargar un prospecto. */
export const CATEGORY_SUGGESTIONS: string[] = TEMPLATES.map((t) => t.categories[0]);

export function templateById(id: string | null): Template | null {
  return TEMPLATES.find((t) => t.id === id) ?? null;
}

/** Contenido inicial: solo datos del lead; nada inventado sobre el negocio. */
export function initialContent(lead: LeadSeed, template: Template | null): DemoContent {
  const place = lead.city ? ` en ${lead.city}` : "";
  const kind = template?.label ?? lead.category?.trim() ?? "";
  return {
    reviewed: false,
    businessName: lead.business_name,
    tagline: `${kind}${place}`.trim(),
    about: "",
    services: (template?.sampleServices ?? []).map((name) => ({ name, description: "" })),
    hours: "",
    phone: lead.phone ?? "",
    whatsapp: "",
    address:
      lead.address && lead.city && norm(lead.address).includes(norm(lead.city))
        ? lead.address
        : [lead.address, lead.city].filter(Boolean).join(", "),
    ctaLabel: "Llamar",
  };
}
