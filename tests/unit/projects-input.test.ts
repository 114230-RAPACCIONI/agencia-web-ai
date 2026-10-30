import { describe, expect, it } from "vitest";
import { parseProject, projectStatusLabel } from "@/lib/projects/input";

const ok = { name: " Web barbería ", price: "150000,5", currency: "ARS", notes: "" };

describe("parseProject", () => {
  it("acepta datos válidos y normaliza", () => {
    expect(parseProject(ok)).toEqual({ name: "Web barbería", price_amount: 150000.5, currency: "ARS", notes: null });
  });
  it("rechaza nombre vacío, precio inválido o moneda desconocida", () => {
    expect(parseProject({ ...ok, name: " " })).toHaveProperty("error");
    expect(parseProject({ ...ok, price: "" })).toHaveProperty("error");
    expect(parseProject({ ...ok, price: "-1" })).toHaveProperty("error");
    expect(parseProject({ ...ok, price: "abc" })).toHaveProperty("error");
    expect(parseProject({ ...ok, currency: "EUR" })).toHaveProperty("error");
  });
  it("etiqueta estados", () => {
    expect(projectStatusLabel("in_progress")).toBe("En curso");
  });
});
