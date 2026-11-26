import { describe, expect, it } from "vitest";
import { learningTabHref, parseLearningTab, weekBars, wordDiff } from "@/lib/ui/learning";

const text = (parts: { text: string; changed: boolean }[], changed: boolean) =>
  parts.filter((p) => p.changed === changed).map((p) => p.text);

describe("wordDiff", () => {
  it("marca solo las palabras que se sacaron y las que se pusieron", () => {
    const d = wordDiff("Tu auto en las mejores manos", "Tu auto en buenas manos");
    expect(text(d.before, true)).toEqual(["las mejores "]);
    expect(text(d.after, true)).toEqual(["buenas "]);
    expect(d.before.map((p) => p.text).join("")).toBe("Tu auto en las mejores manos");
    expect(d.after.map((p) => p.text).join("")).toBe("Tu auto en buenas manos");
  });

  it("un campo nuevo o borrado queda entero como cambio", () => {
    expect(wordDiff("", "Pedí turno")).toEqual({ before: [], after: [{ text: "Pedí turno", changed: true }] });
    expect(wordDiff("Contactar", "")).toEqual({ before: [{ text: "Contactar", changed: true }], after: [] });
  });

  it("no cuenta como cambio el espacio de más al final de una palabra", () => {
    const d = wordDiff("Service\nFrenos", "Service\nFrenos\nTren delantero");
    expect(text(d.before, true)).toEqual([]);
    expect(text(d.after, true)).toEqual(["Tren delantero"]);
  });

  it("un texto reescrito se marca entero aunque comparta palabras sueltas", () => {
    const d = wordDiff("Tu auto en las mejores manos", "Service y frenos en Alta Gracia");
    expect(d.before).toEqual([{ text: "Tu auto en las mejores manos", changed: true }]);
    expect(d.after).toEqual([{ text: "Service y frenos en Alta Gracia", changed: true }]);
  });

  it("textos enormes se marcan enteros sin comparar palabra por palabra", () => {
    const big = Array.from({ length: 600 }, (_, i) => `p${i}`).join(" ");
    const d = wordDiff(big, `${big} más`);
    expect(d.before).toEqual([{ text: big, changed: true }]);
  });
});

describe("weekBars", () => {
  it("rellena las semanas sin textos y va de la más vieja a la actual", () => {
    const now = Date.parse("2026-11-25T12:00:00Z"); // miércoles
    const bars = weekBars(
      [
        { week: "2026-11-23", total: 2, untouched: 1 },
        { week: "2026-11-09", total: 3, untouched: 3 },
      ],
      now,
      4,
    );
    expect(bars.map((b) => b.week)).toEqual(["2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23"]);
    expect(bars.map((b) => b.pct)).toEqual([null, 100, null, 50]);
  });

  it("pestañas", () => {
    expect(parseLearningTab("reglas")).toBe("reglas");
    expect(parseLearningTab("x")).toBeNull();
    expect(learningTabHref("correcciones")).toBe("/aprendizaje?tab=correcciones");
  });
});
