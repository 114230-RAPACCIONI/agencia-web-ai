import { describe, expect, it } from "vitest";
import { funnelBars, linearScale, niceMax, scoreSteps, stackSegments } from "@/lib/ui/chart-scale";

describe("niceMax", () => {
  it("redondea a 1, 2, 2.5, 5 o 10 por potencia de 10", () => {
    expect(niceMax(1)).toBe(1);
    expect(niceMax(7)).toBe(10);
    expect(niceMax(13)).toBe(20);
    expect(niceMax(23)).toBe(25);
    expect(niceMax(60)).toBe(100);
    expect(niceMax(412)).toBe(500);
    expect(niceMax(0.3)).toBeCloseTo(0.5);
  });

  it("devuelve 1 sin datos", () => {
    expect(niceMax(0)).toBe(1);
    expect(niceMax(-4)).toBe(1);
    expect(niceMax(NaN)).toBe(1);
  });
});

describe("linearScale", () => {
  it("interpola y acota al rango", () => {
    const x = linearScale([0, 100], [0, 400]);
    expect(x(25)).toBe(100);
    expect(x(150)).toBe(400);
    expect(x(-10)).toBe(0);
  });

  it("no divide por cero con dominio vacío", () => {
    expect(linearScale([5, 5], [10, 20])(5)).toBe(10);
  });
});

describe("stackSegments", () => {
  const sum = (xs: { pct: number }[]) => Math.round(xs.reduce((s, x) => s + x.pct, 0) * 10) / 10;

  it("suma exactamente 100 y encadena los comienzos", () => {
    const s = stackSegments([
      { key: "a", value: 1 },
      { key: "b", value: 1 },
      { key: "c", value: 1 },
    ]);
    expect(sum(s)).toBe(100);
    expect(s[1].start).toBeCloseTo(s[0].pct, 5);
    expect(s[2].start).toBeCloseTo(s[0].pct + s[1].pct, 5);
  });

  it("no deja desaparecer un estado chico al lado de uno enorme", () => {
    const s = stackSegments([
      { key: "nuevo", value: 400 },
      { key: "ganado", value: 1 },
    ]);
    expect(s[1].pct).toBe(1.5);
    expect(sum(s)).toBe(100);
  });

  it("los vacíos no ocupan lugar y todo vacío da cero", () => {
    expect(stackSegments([{ key: "a", value: 0 }, { key: "b", value: 3 }])[0].pct).toBe(0);
    expect(stackSegments([{ key: "a", value: 0 }]).every((x) => x.pct === 0)).toBe(true);
  });

  it("ignora valores negativos o inválidos", () => {
    const s = stackSegments([
      { key: "a", value: -3 },
      { key: "b", value: NaN },
      { key: "c", value: 2 },
    ]);
    expect(s.map((x) => x.pct)).toEqual([0, 0, 100]);
  });
});

describe("funnelBars", () => {
  const stages = [
    { key: "found", label: "Encontrados", count: 200, rate: null },
    { key: "sent", label: "Enviados", count: 50, rate: 0.25 },
    { key: "won", label: "Venta", count: 0, rate: 0 },
  ];

  it("mide contra la primera etapa y cuenta los perdidos", () => {
    const b = funnelBars(stages, "sent");
    expect(b.map((x) => x.width)).toEqual([1, 0.25, 0]);
    expect(b.map((x) => x.lost)).toEqual([0, 150, 50]);
    expect(b.map((x) => x.worst)).toEqual([false, true, false]);
  });

  it("da ancho cero si no hay base", () => {
    const b = funnelBars([{ key: "found", label: "Encontrados", count: 0, rate: null }], null);
    expect(b[0].width).toBe(0);
  });
});

describe("scoreSteps", () => {
  it("enciende de 1 a 5 escalones", () => {
    expect(scoreSteps(0)).toBe(0);
    expect(scoreSteps(null)).toBe(0);
    expect(scoreSteps(1)).toBe(1);
    expect(scoreSteps(20)).toBe(1);
    expect(scoreSteps(21)).toBe(2);
    expect(scoreSteps(64)).toBe(4);
    expect(scoreSteps(100)).toBe(5);
    expect(scoreSteps(140)).toBe(5);
  });
});
