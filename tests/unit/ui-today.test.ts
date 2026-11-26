import { describe, expect, it } from "vitest";
import {
  deadline,
  dayMonth,
  decisionsLine,
  excerpt,
  groupQueue,
  isToday,
  leadMeta,
  longDate,
  messageWhat,
  missingLine,
  parseSelection,
  sendCeiling,
  startOfToday,
  when,
  type QueueItem,
} from "@/lib/ui/today";

// Miércoles 25/11/2026, 12:00 en Argentina (15:00 UTC).
const NOW = Date.parse("2026-11-25T15:00:00Z");
const H = 3_600_000;
const D = 24 * H;

describe("deadline", () => {
  it("cuenta días enteros que faltan", () => {
    expect(deadline(new Date(NOW + 2 * D + H).toISOString(), NOW)).toEqual({ text: "vence en 2 días", urgent: false });
    expect(deadline(new Date(NOW + D + H).toISOString(), NOW)).toEqual({ text: "vence en 1 día", urgent: true });
  });

  it("con menos de un día cuenta horas, y es urgente", () => {
    expect(deadline(new Date(NOW + 5 * H - 1).toISOString(), NOW)).toEqual({ text: "vence en 5 h", urgent: true });
    expect(deadline(new Date(NOW + 60_000).toISOString(), NOW)).toEqual({ text: "vence en 1 h", urgent: true });
  });

  it("avisa si ya venció", () => {
    expect(deadline(new Date(NOW - 1).toISOString(), NOW)).toEqual({ text: "venció", urgent: true });
    expect(deadline(new Date(NOW - 1).toISOString(), NOW, "vigente")).toEqual({ text: "firma vencida", urgent: true });
  });

  it("dice cuánto le queda a una firma ya dada", () => {
    expect(deadline(new Date(NOW + 6 * D + H).toISOString(), NOW, "vigente")?.text).toBe("firma vigente 6 días");
  });

  it("sin fecha o con fecha rota no hay plazo", () => {
    expect(deadline(null, NOW)).toBeNull();
    expect(deadline("no", NOW)).toBeNull();
  });
});

describe("when", () => {
  it("hoy y ayer con hora argentina", () => {
    expect(when("2026-11-25T12:40:00Z", NOW)).toBe("hoy 09:40");
    expect(when("2026-11-24T21:30:00Z", NOW)).toBe("ayer 18:30");
  });

  it("cuenta el día en Argentina, no en UTC", () => {
    // 02:00 UTC del 25 = 23:00 del 24 en Argentina.
    expect(when("2026-11-25T02:00:00Z", NOW)).toBe("ayer 23:00");
  });

  it("hasta una semana en días; después, la fecha", () => {
    expect(when("2026-11-22T15:00:00Z", NOW)).toBe("hace 3 días");
    expect(when("2026-11-13T15:00:00Z", NOW)).toBe("13 nov");
  });

  it("sin fecha, nada", () => {
    expect(when(null, NOW)).toBe("");
    expect(when("x", NOW)).toBe("");
  });
});

describe("isToday y startOfToday", () => {
  it("usan el día argentino", () => {
    expect(isToday("2026-11-25T03:00:00Z", NOW)).toBe(true);
    expect(isToday("2026-11-25T02:59:00Z", NOW)).toBe(false);
    expect(startOfToday(NOW)).toBe("2026-11-25T03:00:00.000Z");
  });
});

describe("textos", () => {
  it("fecha larga con mayúscula", () => {
    expect(longDate(NOW)).toBe("Miércoles 25 de noviembre");
  });

  it("cuenta decisiones en singular y plural", () => {
    expect(decisionsLine(0)).toBe("No hay decisiones pendientes.");
    expect(decisionsLine(1)).toBe("1 decisión te espera.");
    expect(decisionsLine(7)).toBe("7 decisiones te esperan.");
  });

  it("corta la primera línea del mensaje", () => {
    expect(excerpt("Hola, ¿cómo andan?\nSoy Tomás")).toBe("«Hola, ¿cómo andan?»");
    expect(excerpt("a".repeat(100), 10)).toBe(`«${"a".repeat(9)}…»`);
  });

  it("nombra el mensaje por número de seguimiento y canal", () => {
    expect(messageWhat("whatsapp", null)).toBe("Primer mensaje · WhatsApp");
    expect(messageWhat("email", 2)).toBe("Seguimiento 2 · Email");
    expect(messageWhat("whatsapp", null, true)).toBe("Respuesta · WhatsApp");
  });

  it("junta rubro y ciudad", () => {
    expect(leadMeta("cafetería", "Villa General Belgrano")).toBe("Cafetería · Villa General Belgrano");
    expect(leadMeta(null, "Rosario")).toBe("Rosario");
    expect(leadMeta(null, null)).toBe("");
  });
});

describe("groupQueue", () => {
  const item = (o: Partial<QueueItem>): QueueItem => ({
    key: "demo:x",
    kind: "demo_firma",
    leadId: "l",
    name: "A",
    meta: "",
    what: "",
    detail: "",
    tag: { tone: "firma", text: "" },
    when: { text: "", urgent: false },
    verb: "Firmar",
    sortAt: 0,
    href: "/demos/x",
    thumb: null,
    shop: "borrador",
    ...o,
  });

  it("agrupa en el orden fijo y saca los grupos vacíos", () => {
    const g = groupQueue(
      [item({ kind: "demo_diseno", key: "demo:1" }), item({ kind: "msg_firma", key: "msg:2" }), item({ kind: "msg_mandar", key: "msg:3" })],
      10,
    );
    expect(g.map((x) => x.id)).toEqual(["firma", "mandar", "preparar"]);
  });

  it("las respuestas van antes que las firmas", () => {
    const g = groupQueue([item({ kind: "demo_firma", key: "demo:1" }), item({ kind: "respuesta", key: "lead:2" })], 10);
    expect(g.map((x) => x.id)).toEqual(["contestar", "firma"]);
  });

  it("ordena por plazo y corta, pero cuenta el total", () => {
    const g = groupQueue(
      [item({ key: "demo:a", sortAt: 3 }), item({ key: "demo:b", sortAt: 1 }), item({ key: "demo:c", sortAt: 2 })],
      2,
    );
    expect(g[0].items.map((i) => i.key)).toEqual(["demo:b", "demo:c"]);
    expect(g[0].total).toBe(3);
  });

  it("en Para preparar va primero lo más avanzado", () => {
    const g = groupQueue(
      [item({ key: "demo:a", kind: "demo_diseno", sortAt: 1 }), item({ key: "demo:b", kind: "demo_pedir", sortAt: 9 }), item({ key: "demo:c", kind: "demo_revisar", sortAt: 2 })],
      5,
    );
    expect(g[0].items.map((i) => i.key)).toEqual(["demo:b", "demo:c", "demo:a"]);
  });
});

describe("sendCeiling", () => {
  it("cuenta contra el techo de 60", () => {
    expect(sendCeiling(1)).toEqual({ sent: 1, max: 60, ratio: 1 / 60, level: "ok", text: "1 de 60" });
    expect(sendCeiling(0).ratio).toBe(0);
  });

  it("avisa desde el 80 % y en el techo", () => {
    expect(sendCeiling(47).level).toBe("ok");
    expect(sendCeiling(48).level).toBe("cerca");
    expect(sendCeiling(60).level).toBe("tope");
    expect(sendCeiling(75)).toMatchObject({ level: "tope", ratio: 1, text: "75 de 60" });
  });

  it("no se rompe con valores raros", () => {
    expect(sendCeiling(-3).sent).toBe(0);
    expect(sendCeiling(Number.NaN).sent).toBe(0);
    expect(sendCeiling(5, 0)).toMatchObject({ ratio: 1, level: "tope" });
  });
});

describe("parseSelection", () => {
  const id = "0e77ecf2-799f-4107-b2f2-d83ff45e69ea";

  it("acepta tipos conocidos con UUID", () => {
    expect(parseSelection(`demo:${id}`)).toEqual({ type: "demo", id, key: `demo:${id}` });
    expect(parseSelection(`msg:${id.toUpperCase()}`)?.key).toBe(`msg:${id}`);
  });

  it("rechaza lo demás", () => {
    expect(parseSelection(undefined)).toBeNull();
    expect(parseSelection(`otra:${id}`)).toBeNull();
    expect(parseSelection("demo:123")).toBeNull();
    expect(parseSelection(`demo:${id}:x`)).toBeNull();
    expect(parseSelection(["demo", id])).toBeNull();
  });
});

describe("missingLine y dayMonth", () => {
  const full = { hours: "9 a 18", phone: "1", whatsapp: "", address: "Calle 1", services: [1] };
  it("lista lo que falta con «ni» al final", () => {
    expect(missingLine(full)).toBe("");
    expect(missingLine({ ...full, hours: "" })).toBe("sin horarios");
    expect(missingLine({ ...full, hours: "", address: "" })).toBe("sin horarios ni dirección");
    expect(missingLine({ hours: "", phone: "", whatsapp: "", address: "", services: [] })).toBe("sin horarios, teléfono, dirección ni servicios");
  });
  it("con WhatsApp no falta el teléfono", () => {
    expect(missingLine({ ...full, phone: "", whatsapp: "549" })).toBe("");
  });
  it("fecha corta en hora argentina", () => {
    expect(dayMonth("2026-12-09T15:00:00Z")).toBe("9 dic");
    expect(dayMonth(null)).toBe("");
  });
});
