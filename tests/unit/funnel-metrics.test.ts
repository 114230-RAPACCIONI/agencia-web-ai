import { describe, expect, it } from "vitest";
import { formatRate, parseDimension, parseFunnelRows, sinceFor, summarize, type FunnelRow } from "@/lib/metrics/funnel";

const row = (o: Partial<FunnelRow> = {}): FunnelRow => ({
  key: "k",
  label: "K",
  found: 100,
  contactable: 80,
  approved: 60,
  sent: 50,
  demo_opened: 10,
  replied: 5,
  meeting: 2,
  won: 1,
  ...o,
});

describe("summarize", () => {
  it("calcula el % sobre la etapa anterior", () => {
    const s = summarize(row());
    expect(s.stages[0].rate).toBeNull();
    expect(s.stages[1].rate).toBeCloseTo(0.8);
    expect(s.stages[4].rate).toBeCloseTo(0.2);
  });
  it("marca la etapa con mayor caída", () => {
    expect(summarize(row()).worst).toBe("demo_opened");
    expect(summarize(row({ won: 5, demo_opened: 5 })).worst).toBe("demo_opened");
  });
  it("sin base no hay porcentaje ni caída", () => {
    const s = summarize(row({ found: 10, contactable: 0, approved: 0, sent: 0, demo_opened: 0, replied: 0, meeting: 0, won: 0 }));
    expect(s.stages[2].rate).toBeNull();
    expect(s.worst).toBeNull();
    expect(s.smallSample).toBe(true);
  });
  it("ignora caídas cuya base es chica", () => {
    // sent=50 pero demo_opened sobre una base de 10 no cuenta como "peor" por ruido
    const s = summarize(row({ sent: 10, demo_opened: 0, replied: 0, meeting: 0, won: 0 }));
    expect(s.worst).not.toBe("replied");
    expect(s.worst).not.toBe("won");
  });
});

describe("parseFunnelRows", () => {
  it("convierte bigint-string a número y descarta basura", () => {
    const [r] = parseFunnelRows([{ key: "a", label: "A", found: "12", contactable: "9", sent: -3 }]);
    expect(r.found).toBe(12);
    expect(r.contactable).toBe(9);
    expect(r.sent).toBe(0);
    expect(r.won).toBe(0);
  });
  it("devuelve vacío si no es lista", () => {
    expect(parseFunnelRows(null)).toEqual([]);
  });
});

describe("parseDimension / formatRate", () => {
  it("cae a campaña con valores raros", () => {
    expect(parseDimension("category")).toBe("category");
    expect(parseDimension("x")).toBe("campaign");
    expect(parseDimension(undefined)).toBe("campaign");
  });
  it("formatea porcentajes", () => {
    expect(formatRate(null)).toBe("—");
    expect(formatRate(0.8)).toBe("80 %");
    expect(formatRate(0.025)).toBe("2,5 %");
  });
});

describe("sinceFor", () => {
  it("resta días o devuelve undefined", () => {
    expect(sinceFor(null)).toBeUndefined();
    expect(sinceFor(7, Date.parse("2026-10-30T00:00:00Z"))).toBe("2026-10-23T00:00:00.000Z");
  });
});
