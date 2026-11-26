import { describe, expect, it } from "vitest";
import { summarize, type FunnelRow } from "@/lib/metrics/funnel";
import { ALL_KEY, dropLine, groupLabel, rateLabel, stageAction, totalRow } from "@/lib/ui/metrics";

const row = (o: Partial<FunnelRow> = {}): FunnelRow => ({
  key: "k",
  label: "K",
  found: 148,
  contactable: 142,
  approved: 2,
  sent: 3,
  demo_opened: 0,
  replied: 3,
  meeting: 0,
  won: 0,
  ...o,
});

describe("totalRow", () => {
  it("suma etapa por etapa", () => {
    const t = totalRow([row(), row({ found: 2, contactable: 2, approved: 1, sent: 1, replied: 0 })]);
    expect(t).toMatchObject({ key: ALL_KEY, found: 150, contactable: 144, approved: 3, sent: 4, replied: 3, won: 0 });
  });
  it("sin grupos da todo en cero", () => {
    expect(totalRow([]).found).toBe(0);
  });
});

describe("groupLabel", () => {
  it("pone mayúscula al rubro", () => {
    expect(groupLabel("category", "cafetería", "cafetería")).toBe("Cafetería");
  });
  it("nombra plantillas y versiones", () => {
    expect(groupLabel("template", "taller", "taller")).toBe("Taller mecánico");
    expect(groupLabel("template", "sin-plantilla", "Sin plantilla")).toBe("Sin plantilla");
    expect(groupLabel("variant", "observacion", "observacion")).toBe("Con una observación");
    expect(groupLabel("variant", "sin-version", "Sin versión")).toBe("Sin versión");
  });
  it("deja las campañas como vienen", () => {
    expect(groupLabel("campaign", "x", "Ficticio local")).toBe("Ficticio local");
  });
});

describe("dropLine", () => {
  it("dice dónde está la mayor caída con números", () => {
    const d = dropLine(summarize(row()));
    expect(d.lead).toBe("La mayor caída está en «Mensaje aprobado».");
    expect(d.detail).toBe("De 142 en «Contactables», 2 llegaron a «Mensaje aprobado» (1,4 %). Se quedaron 140 en el camino.");
  });
  it("con muestra chica no marca caída", () => {
    expect(dropLine(summarize(row({ found: 2, contactable: 2, approved: 1, sent: 1, replied: 0 }))).lead).toBe("Muestra chica.");
  });
  it("sin prospectos lo dice", () => {
    expect(dropLine(summarize(row({ found: 0, contactable: 0, approved: 0, sent: 0, replied: 0 }))).lead).toMatch(/Todavía no hay/);
  });
  it("con base grande pero sin caída medible lo explica", () => {
    const d = dropLine(summarize(row({ found: 40, contactable: 10, approved: 0, sent: 0, replied: 0 })));
    // Encontrados → Contactables tiene base 40: esa es la caída.
    expect(d.lead).toBe("La mayor caída está en «Contactables».");
  });
});

describe("stageAction", () => {
  it("lleva a destrabar la etapa", () => {
    expect(stageAction("approved")).toEqual({ href: "/aprobaciones", label: "Ir a Aprobaciones" });
    expect(stageAction(null)).toBeNull();
    expect(stageAction("found")).toBeNull();
  });
});

describe("rateLabel", () => {
  const stages = [
    { count: 10, rate: null },
    { count: 4, rate: 0.4 },
    { count: 7, rate: 1.75 },
  ];

  it("muestra el porcentaje sobre la etapa anterior", () => {
    expect(rateLabel(stages, 1)).toBe("40 %");
    expect(rateLabel(stages, 0)).toBe("—");
  });

  it("si llegaron más que a la anterior dice cuántos más, no un porcentaje de más de 100", () => {
    expect(rateLabel(stages, 2)).toBe("+3 fuera de orden");
  });
});
