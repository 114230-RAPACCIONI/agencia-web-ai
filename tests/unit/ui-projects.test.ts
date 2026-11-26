import { describe, expect, it } from "vitest";
import { countByStatus, parseProjectFilter, priceText, projectFilterHref, projectTotals } from "@/lib/ui/projects";

describe("projectTotals", () => {
  it("suma por moneda sin mezclar, deja fuera los cancelados y separa vendido de propuesto", () => {
    const { byCurrency, unpriced } = projectTotals([
      { status: "proposal", price_amount: 450000, currency: "ARS" },
      { status: "in_progress", price_amount: "900000.00", currency: "ARS" },
      { status: "delivered", price_amount: 1200, currency: "USD" },
      { status: "review", price_amount: 800, currency: "USD" },
      { status: "cancelled", price_amount: 300000, currency: "ARS" },
      { status: "proposal", price_amount: null, currency: "ARS" },
    ]);
    expect(byCurrency).toEqual([
      { currency: "ARS", total: 1350000, sold: 900000, proposed: 450000, count: 2 },
      { currency: "USD", total: 2000, sold: 2000, proposed: 0, count: 2 },
    ]);
    expect(unpriced).toBe(1);
  });

  it("no arrastra errores de coma flotante y pone ARS y USD antes que otras monedas", () => {
    const { byCurrency } = projectTotals([
      { status: "proposal", price_amount: 0.1, currency: "EUR" },
      { status: "proposal", price_amount: 0.2, currency: "EUR" },
      { status: "proposal", price_amount: 5, currency: "usd" },
    ]);
    expect(byCurrency.map((c) => c.currency)).toEqual(["USD", "EUR"]);
    expect(byCurrency[1].total).toBe(0.3);
  });

  it("sin proyectos no hay totales", () => {
    expect(projectTotals([])).toEqual({ byCurrency: [], unpriced: 0 });
  });
});

describe("filtros y precio", () => {
  it("acepta solo estados conocidos", () => {
    expect(parseProjectFilter("delivered")).toBe("delivered");
    expect(parseProjectFilter("nada")).toBeNull();
    expect(parseProjectFilter(undefined)).toBeNull();
    expect(projectFilterHref("review")).toBe("/proyectos?f=review");
    expect(projectFilterHref(null)).toBe("/proyectos");
  });

  it("cuenta por estado", () => {
    expect(countByStatus([{ status: "proposal" }, { status: "proposal" }, { status: "otro" }])).toMatchObject({ proposal: 2, delivered: 0 });
  });

  it("sin precio no es cero", () => {
    expect(priceText(null, "ARS")).toBeNull();
    expect(priceText(450000, "ARS")).toBe("ARS 450.000");
    expect(priceText("1200.50", "USD")).toBe("USD 1.200,5");
  });
});
