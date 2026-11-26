import { describe, expect, it } from "vitest";
import { LEAD_STATUSES } from "@/lib/leads/status";
import { DEMO_STATUSES } from "@/lib/demos/status";
import { PROJECT_STATUSES } from "@/lib/projects/input";
import { TONES, TONE_CLASS, statusText, statusTone } from "@/lib/ui/status-tone";

describe("TONE_CLASS", () => {
  it("tiene una clase literal por tono", () => {
    for (const t of TONES) expect(TONE_CLASS[t]).toBe(`tone-${t}`);
  });
});

describe("statusTone", () => {
  it("da un tono conocido a cada estado de cada tabla", () => {
    for (const s of LEAD_STATUSES) expect(TONES).toContain(statusTone("lead", s));
    for (const s of DEMO_STATUSES) expect(TONES).toContain(statusTone("demo", s));
    for (const s of PROJECT_STATUSES) expect(TONES).toContain(statusTone("project", s));
  });

  it("usa firma para todo lo que espera la aprobación del admin", () => {
    expect(statusTone("demo", "pending_approval")).toBe("firma");
    expect(statusTone("message", "pending_approval")).toBe("firma");
    expect(statusTone("approval", "pending")).toBe("firma");
    expect(statusTone("project", "proposal")).toBe("firma");
  });

  it("separa lo cerrado de lo ganado", () => {
    expect(statusTone("lead", "won")).toBe("ganado");
    expect(statusTone("lead", "lost")).toBe("cerrado");
    expect(statusTone("lead", "discarded")).toBe("cerrado");
    expect(statusTone("demo", "revoked")).toBe("cerrado");
    expect(statusTone("demo", "expired")).toBe("cerrado");
  });

  it("marca la respuesta del prospecto con su propio tono", () => {
    expect(statusTone("lead", "replied")).toBe("resp");
    expect(statusTone("message", "received")).toBe("resp");
  });

  it("cae en neutro con un estado desconocido", () => {
    expect(statusTone("lead", "raro")).toBe("nuevo");
    expect(statusTone("message", "")).toBe("nuevo");
  });
});

describe("statusText", () => {
  it("reusa las etiquetas de cada módulo", () => {
    expect(statusText("lead", "demo_ready")).toBe("Demo lista");
    expect(statusText("demo", "pending_approval")).toBe("Esperando tu firma");
    expect(statusText("project", "in_progress")).toBe("En curso");
    expect(statusText("message", "pending_approval")).toBe("Pendiente de aprobación");
    expect(statusText("approval", "rejected")).toBe("Rechazada");
  });

  it("muestra el valor crudo si no lo conoce", () => {
    expect(statusText("message", "bounced")).toBe("bounced");
  });
});
