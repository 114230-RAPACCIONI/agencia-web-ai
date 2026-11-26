import { describe, expect, it, vi } from "vitest";

// Sin páginas a medida registradas en el repo: una de prueba para el nombre y la miniatura.
vi.mock("@/components/demo/custom/metas", () => {
  const page = {
    key: "cafe-prueba-v1",
    business: "Café de Prueba",
    category: "cafetería",
    city: "Rosario",
    signature: {
      headingFont: "Fraunces",
      bodyFont: "Ledger",
      palette: { bg: "#f4efe6", ink: "#1f1b16", accent: "#a8481f" },
      hero: "object-centerpiece",
      heroNote: "Taza tallada en el centro.",
      motif: "vapor que sube con el scroll",
      sections: ["hero", "menu", "contact"],
      imagery: "generated",
    },
  };
  return { CUSTOM_PAGE_METAS: [page], customPageMeta: (k: string | null | undefined) => (k === page.key ? page : null) };
});
import { parseDemoContent } from "@/lib/demos/content";
import {
  DEMO_FILTERS,
  approvalByMessage,
  channelStates,
  contentRows,
  demoFilterHref,
  demoFilterOf,
  designLabel,
  hasDesign,
  lastOutbound,
  parseDemoFilter,
  shopState,
  stepText,
  unanswered,
  viewsText,
  viniloText,
} from "@/lib/ui/demos";
import { demoNextAction } from "@/lib/ui/next-action";

const NONE = { custom_page: null, template: null, design_spec: null };
const NOW = Date.parse("2026-11-25T15:00:00Z");

describe("filtros", () => {
  it("lee solo filtros conocidos", () => {
    expect(parseDemoFilter("firma")).toBe("firma");
    expect(parseDemoFilter("draft")).toBeNull();
    expect(parseDemoFilter(["firma"])).toBeNull();
    expect(parseDemoFilter(undefined)).toBeNull();
  });
  it("arma el link y Todas no lleva parámetro", () => {
    expect(demoFilterHref(null)).toBe("/demos");
    expect(demoFilterHref("diseno")).toBe("/demos?f=diseno");
  });
  it("cada estado cae en un filtro y el borrador se parte por el diseño", () => {
    expect(demoFilterOf({ ...NONE, status: "draft" })).toBe("diseno");
    expect(demoFilterOf({ ...NONE, custom_page: "x", status: "draft" })).toBe("preparacion");
    expect(demoFilterOf({ ...NONE, template: "hotel", status: "draft" })).toBe("preparacion");
    expect(demoFilterOf({ ...NONE, status: "pending_approval" })).toBe("firma");
    expect(demoFilterOf({ ...NONE, status: "approved" })).toBe("aprobada");
    expect(demoFilterOf({ ...NONE, status: "published" })).toBe("publicada");
    expect(demoFilterOf({ ...NONE, status: "revoked" })).toBe("cerrada");
    expect(demoFilterOf({ ...NONE, status: "expired" })).toBe("cerrada");
    const keys = DEMO_FILTERS.map((f) => f.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("diseño", () => {
  it("nombra la página a medida por su motivo", () => {
    const l = designLabel({ ...NONE, custom_page: "cafe-prueba-v1" });
    expect(l.kind).toBe("A medida");
    expect(l.name).not.toBe("cafe-prueba-v1");
    expect(l.name.charAt(0)).toBe(l.name.charAt(0).toUpperCase());
  });
  it("marca una página que no está en el código", () => {
    expect(designLabel({ ...NONE, custom_page: "no-existe" })).toEqual({ name: "no-existe (no registrada)", kind: "A medida" });
  });
  it("plantilla, generada y pendiente", () => {
    expect(designLabel({ ...NONE, template: "hotel" }).kind).toBe("Plantilla");
    expect(designLabel({ ...NONE, template: "rara" })).toEqual({ name: "rara", kind: "Plantilla" });
    expect(designLabel({ ...NONE, design_spec: {} })).toEqual({ name: "Diseño generado", kind: "Generada" });
    expect(designLabel(NONE)).toEqual({ name: "Sin diseño", kind: null });
    expect(hasDesign(NONE)).toBe(false);
  });
});

describe("vidriera", () => {
  it("estado y vinilo según la demo", () => {
    expect(shopState({ ...NONE, status: "draft" })).toBe("vacia");
    expect(shopState({ ...NONE, template: "hotel", status: "pending_approval" })).toBe("borrador");
    expect(shopState({ ...NONE, status: "published" })).toBe("publicada");
    expect(shopState({ ...NONE, status: "expired" })).toBe("cerrada");
    expect(viniloText({ ...NONE, status: "draft" }, "")).toBe("Sin diseño");
    expect(viniloText({ ...NONE, template: "x", status: "draft" }, "")).toBe("Borrador");
    expect(viniloText({ ...NONE, status: "published" }, "9 dic")).toBe("Publicada · vence 9 dic");
    expect(viniloText({ ...NONE, status: "published" }, "")).toBe("Publicada");
    expect(viniloText({ ...NONE, status: "revoked" }, "")).toBe("Revocada");
  });
});

describe("canales", () => {
  const msgs = [
    { id: "a", status: "sent", direction: "outbound", created_at: "2026-11-20T10:00:00Z" },
    { id: "b", status: "pending_approval", direction: "outbound", created_at: "2026-11-24T10:00:00Z" },
    { id: "c", status: "received", direction: "inbound", created_at: "2026-11-25T10:00:00Z" },
  ];
  it("el último saliente ignora lo que respondió", () => {
    expect(lastOutbound(msgs)?.id).toBe("b");
    expect(lastOutbound([])).toBeUndefined();
  });
  it("la respuesta sin contestar es la recibida después del último saliente", () => {
    expect(unanswered(msgs)?.id).toBe("c");
    const answered = [...msgs, { id: "d", status: "draft", direction: "outbound", created_at: "2026-11-25T11:00:00Z" }];
    expect(unanswered(answered)).toBeUndefined();
    expect(unanswered([msgs[0]])).toBeUndefined();
    const sent = [msgs[0], msgs[2]];
    const ch = channelStates([{ channel: "whatsapp", messages: sent }], new Map());
    expect(ch).toEqual([{ status: "sent", approval: null, replied: true }]);
    expect(demoNextAction({ status: "published", hasDesign: true, reviewed: true, channels: ch }).key).toBe("answer");
  });
  it("la aprobada le gana a la pendiente y a la rechazada", () => {
    const m = approvalByMessage([
      { message_id: "b", status: "rejected" },
      { message_id: "b", status: "approved" },
      { message_id: "b", status: "pending" },
      { message_id: "x", status: "rejected" },
      { message_id: null, status: "pending" },
    ]);
    expect(m.get("b")).toBe("approved");
    expect(m.get("x")).toBe("rejected");
    expect(m.size).toBe(2);
  });
  it("un canal sin salientes no cuenta y la próxima acción sale de los otros", () => {
    const ch = channelStates(
      [
        { channel: "whatsapp", messages: msgs },
        { channel: "email", messages: [msgs[2]] },
      ],
      new Map([["b", "approved"]]),
    );
    expect(ch).toEqual([{ status: "pending_approval", approval: "approved", replied: true }]);
    expect(demoNextAction({ status: "published", hasDesign: true, reviewed: true, channels: ch }).key).toBe("send");
    expect(demoNextAction({ status: "published", hasDesign: true, reviewed: true, channels: [] }).key).toBe("draft_message");
  });
});

describe("textos", () => {
  it("el paso del medidor", () => {
    expect(stepText(0)).toBe("Paso 1 de 5: Diseño");
    expect(stepText(4)).toBe("Paso 5 de 5: Enviada");
    expect(stepText(5)).toBe("Todos los pasos hechos");
    expect(stepText(null)).toBe("Fuera del flujo");
  });
  it("las aperturas muestran el cero", () => {
    expect(viewsText(0, null, NOW)).toBe("Todavía no la abrió nadie");
    expect(viewsText(1, "2026-11-25T13:20:00Z", NOW)).toBe("Abierta 1 vez · última hoy 10:20");
    expect(viewsText(3, null, NOW)).toBe("Abierta 3 veces");
  });
  it("el contenido que se firma marca lo que falta", () => {
    const rows = contentRows(
      parseDemoContent({ businessName: "Bruma", services: [{ name: "Café", description: "de filtro" }, { name: "Tostado" }] }),
    );
    expect(rows.find((r) => r.label === "Nombre")?.value).toBe("Bruma");
    expect(rows.find((r) => r.label === "Horarios")?.value).toBeNull();
    expect(rows.find((r) => r.label === "2 servicios")?.value).toBe("Café: de filtro\nTostado");
    expect(rows.find((r) => r.label === "Botón")?.value).toBe("Contactar");
  });
});
