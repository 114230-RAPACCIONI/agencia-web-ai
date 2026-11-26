/**
 * La próxima acción de cada pantalla: una sola, la que destraba el trabajo. Puro y sin red,
 * así el Inicio, el detalle del prospecto y el de la demo dicen siempre lo mismo.
 */

export type ActionEmphasis = "firma" | "normal" | "pasiva";

export type NextAction<K extends string = string> = {
  key: K;
  title: string;
  detail: string;
  /** "firma" = la decisión que solo toma el admin (botón amarillo). "pasiva" = no hay nada que hacer. */
  emphasis: ActionEmphasis;
};

/** Variante de Button para el botón de la próxima acción: el amarillo queda solo para las firmas. */
export function buttonVariantFor(emphasis: ActionEmphasis): "firma" | "default" | "outline" {
  return emphasis === "firma" ? "firma" : emphasis === "normal" ? "default" : "outline";
}

/** Pasos del stepper de la demo, en orden. */
export const DEMO_STEPS = ["Diseño", "Contenido", "Aprobación", "Publicada", "Enviada"] as const;

export type ChannelState = {
  /** Estado del último mensaje saliente del canal, o null si no hay. */
  status: string | null;
  /** Aprobación de envío vigente (no consumida) de ese mensaje. */
  approval?: string | null;
  /** Llegó una respuesta después del último saliente y todavía no se le contestó. */
  replied?: boolean;
};

export type DemoInput = {
  status: string;
  hasDesign: boolean;
  reviewed: boolean;
  /** Solo importa con la demo publicada. */
  channels?: readonly ChannelState[];
};

export type DemoActionKey =
  | "design"
  | "review"
  | "request_approval"
  | "approve"
  | "publish"
  | "draft_message"
  | "request_send_approval"
  | "approve_message"
  | "send"
  | "answer"
  | "await_reply"
  | "closed";

export type DemoNextAction = NextAction<DemoActionKey> & {
  /** Índice en DEMO_STEPS del paso actual; DEMO_STEPS.length = todo hecho; null = fuera del flujo. */
  step: number | null;
};

function channelAction(channels: readonly ChannelState[]): DemoNextAction {
  const has = (pred: (c: ChannelState) => boolean) => channels.some(pred);
  if (has((c) => c.status === "pending_approval" && c.approval === "approved"))
    return {
      key: "send",
      title: "Mandar el mensaje aprobado",
      detail: "Se abre WhatsApp o el mail con el texto listo y queda marcado como enviado.",
      emphasis: "firma",
      step: 4,
    };
  if (has((c) => c.status === "pending_approval"))
    return {
      key: "approve_message",
      title: "Aprobar el mensaje",
      detail: "Leé el texto. Al aprobarlo autorizás mandarlo tal cual; si cambia, hay que volver a aprobar.",
      emphasis: "firma",
      step: 4,
    };
  if (has((c) => c.status === "draft"))
    return {
      key: "request_send_approval",
      title: "Pedir aprobación del mensaje",
      detail: "El borrador está guardado. Revisalo y pedí la aprobación para poder mandarlo.",
      emphasis: "normal",
      step: 4,
    };
  if (has((c) => c.status === "sent" && !!c.replied))
    return {
      key: "answer",
      title: "Contestar la respuesta",
      detail: "Respondió. Redactá la respuesta en su canal: sale un texto base para reescribir, lo firmás y lo mandás.",
      emphasis: "normal",
      step: DEMO_STEPS.length,
    };
  if (has((c) => c.status === "sent"))
    return {
      key: "await_reply",
      title: "Esperar la respuesta",
      detail: "Quedó como enviado. Cuando conteste, registrá la respuesta en la conversación.",
      emphasis: "pasiva",
      step: DEMO_STEPS.length,
    };
  return {
    key: "draft_message",
    title: "Redactar el primer mensaje",
    detail: "La demo está publicada. El link se agrega al mandar el mensaje.",
    emphasis: "normal",
    step: 4,
  };
}

export function demoNextAction(d: DemoInput): DemoNextAction {
  switch (d.status) {
    case "draft":
      if (!d.hasDesign)
        return {
          key: "design",
          title: "Diseñar la página a medida",
          detail: "Copiá el resumen y pegalo en una sesión de Droid o Claude Code. Después elegí la página acá.",
          emphasis: "normal",
          step: 0,
        };
      if (!d.reviewed)
        return {
          key: "review",
          title: "Revisar el contenido",
          detail: "Corregí los textos, marcá el contenido como revisado y guardá.",
          emphasis: "normal",
          step: 1,
        };
      return {
        key: "request_approval",
        title: "Pedir aprobación para publicar",
        detail: "El contenido está revisado. La aprobación vale solo para este contenido.",
        emphasis: "normal",
        step: 1,
      };
    case "pending_approval":
      return {
        key: "approve",
        title: "Firmar la demo",
        detail: "Revisá la vista previa. Al firmar autorizás publicar exactamente este contenido.",
        emphasis: "firma",
        step: 2,
      };
    case "approved":
      return {
        key: "publish",
        title: "Publicar la demo",
        detail: "Le da un link fijo que vence a los 14 días. Anda cuando subís el sitio.",
        emphasis: "firma",
        step: 3,
      };
    case "published":
      return channelAction(d.channels ?? []);
    default:
      return {
        key: "closed",
        title: "La demo ya no es pública",
        detail: d.status === "expired" ? "Venció el link. Podés crear una demo nueva." : "Se revocó el link.",
        emphasis: "pasiva",
        step: null,
      };
  }
}

export type LeadInput = {
  status: string;
  name: string;
  hasContact: boolean;
  /** Demos del prospecto, la más nueva primero. */
  demos: readonly DemoInput[];
  /** Dirección del último mensaje del hilo (enviado o recibido), o null si no hay. */
  lastMessage: "inbound" | "outbound" | null;
  /** Estado de cada proyecto y de sus condiciones ("pending" | "approved" | "none"). */
  projects: readonly { status: string; terms: string }[];
};

export type LeadActionKey =
  | DemoActionKey
  | "closed_lead"
  | "approve_terms"
  | "answer"
  | "proposal"
  | "await_terms"
  | "start_project"
  | "follow_project"
  | "add_contact"
  | "create_demo";

export type LeadNextAction = NextAction<LeadActionKey> & {
  /** Índice en `demos` de la demo a la que lleva la acción, si corresponde. */
  demoIndex: number | null;
};

const CLOSED_DEMO = new Set(["expired", "revoked"]);

export function leadNextAction(l: LeadInput): LeadNextAction {
  const base = { demoIndex: null };
  if (l.status === "discarded" || l.status === "lost")
    return {
      ...base,
      key: "closed_lead",
      title: "Sin acción",
      detail: l.status === "lost" ? "El prospecto quedó perdido." : "El prospecto está descartado.",
      emphasis: "pasiva",
    };

  const open = l.projects.filter((p) => p.status !== "cancelled");
  if (open.some((p) => p.status === "proposal" && p.terms === "pending"))
    return {
      ...base,
      key: "approve_terms",
      title: "Aprobar las condiciones",
      detail: `${l.name} aceptó la propuesta. Aprobá las condiciones para pasar el proyecto a «En curso».`,
      emphasis: "firma",
    };
  if (open.some((p) => p.status === "proposal" && p.terms === "approved"))
    return {
      ...base,
      key: "start_project",
      title: "Pasar el proyecto a «En curso»",
      detail: "Las condiciones están aprobadas. El prospecto queda Ganado.",
      emphasis: "normal",
    };

  if (l.lastMessage === "inbound")
    return {
      ...base,
      key: "answer",
      title: `Contestarle a ${l.name}`,
      detail: "Respondió y todavía no le contestaste. Leé lo que mandó y contestale por el mismo canal.",
      emphasis: "normal",
    };

  if (open.some((p) => p.status === "proposal"))
    return {
      ...base,
      key: "await_terms",
      title: "Esperar que acepte la propuesta",
      detail: "Cuando la acepte, pedí la aprobación de las condiciones.",
      emphasis: "pasiva",
    };
  if (open.length)
    return {
      ...base,
      key: "follow_project",
      title: "Seguir el proyecto",
      detail: "El proyecto está en marcha. Los cambios de estado se hacen en Propuesta.",
      emphasis: "pasiva",
    };

  if (l.status === "negotiating")
    return {
      ...base,
      key: "proposal",
      title: "Armar la propuesta",
      detail: "Está negociando. Cargá el proyecto con el precio para mandarle la propuesta.",
      emphasis: "normal",
    };

  const idx = l.demos.findIndex((d) => !CLOSED_DEMO.has(d.status));
  if (idx >= 0) {
    const a = demoNextAction(l.demos[idx]);
    if (a.key === "draft_message" && !l.hasContact)
      return {
        ...base,
        key: "add_contact",
        title: "Conseguir un teléfono o un mail",
        detail: "La demo está publicada pero no hay cómo mandarla. Cargá un contacto.",
        emphasis: "normal",
      };
    return { key: a.key, title: a.title, detail: a.detail, emphasis: a.emphasis, demoIndex: idx };
  }

  return {
    ...base,
    key: "create_demo",
    title: l.demos.length ? "Crear una demo nueva" : "Crear la demo a medida",
    detail: l.demos.length
      ? "Las demos anteriores ya no son públicas."
      : "Queda pendiente de diseño: se diseña desde cero para este negocio.",
    emphasis: "normal",
  };
}
