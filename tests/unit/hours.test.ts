import { describe, expect, it } from "vitest";
import { localNow, parseSchedule, statusAt } from "../../src/lib/demos/hours";

const H = "Lunes: cerrado\nMartes a viernes: 7:30 a 19:30\nSábados y domingos: 8:30 a 12:30 y 15:30 a 19:30";

describe("hours", () => {
  it("lee rangos, listas, cortes y cerrado", () => {
    const s = parseSchedule(H)!;
    expect(s[1]).toEqual([]);
    expect(s[3]).toEqual([[450, 1170]]);
    expect(s[6]).toEqual([[510, 750], [930, 1170]]);
    expect(s[0]).toEqual(s[6]);
  });

  it("devuelve null si no entiende el texto", () => {
    expect(parseSchedule("Consultar por WhatsApp")).toBeNull();
    expect(parseSchedule("")).toBeNull();
  });

  it("calcula abierto ahora y próxima apertura", () => {
    const s = parseSchedule(H)!;
    expect(statusAt(s, 3, 600)).toEqual({ open: true, text: "Abierto ahora, hasta las 19:30" });
    expect(statusAt(s, 6, 800).text).toBe("Cerrado, abre hoy a las 15:30");
    expect(statusAt(s, 0, 1200).text).toBe("Cerrado, abre el martes a las 7:30");
    expect(statusAt(s, 2, 1200).text).toBe("Cerrado, abre mañana a las 7:30");
  });

  it("usa la hora de Argentina", () => {
    expect(localNow(new Date("2026-10-28T13:30:00Z"))).toEqual({ day: 3, minutes: 630 });
  });
});
