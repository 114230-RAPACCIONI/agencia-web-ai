import { describe, expect, it } from "vitest";
import {
  actionTarget,
  conversationFact,
  eventLine,
  leadTabHref,
  parseLeadTab,
  pointsWidth,
  sourceLabel,
  termsByProject,
} from "@/lib/ui/lead-detail";

const LEAD = "11111111-1111-4111-8111-111111111111";
const NOW = Date.parse("2026-11-25T12:00:00Z");

describe("parseLeadTab", () => {
  it("acepta solo las pestañas conocidas", () => {
    expect(parseLeadTab("conversacion")).toBe("conversacion");
    expect(parseLeadTab("propuesta")).toBe("propuesta");
    expect(parseLeadTab("otra")).toBe("resumen");
    expect(parseLeadTab(["propuesta"])).toBe("resumen");
    expect(parseLeadTab(undefined)).toBe("resumen");
  });
});

describe("leadTabHref", () => {
  it("Resumen no lleva parámetro", () => {
    expect(leadTabHref(LEAD, "resumen")).toBe(`/leads/${LEAD}`);
    expect(leadTabHref(LEAD, "conversacion", "#responder")).toBe(`/leads/${LEAD}?tab=conversacion#responder`);
  });
});

describe("termsByProject", () => {
  it("usa la aprobación más reciente de cada proyecto", () => {
    const m = termsByProject(
      [
        { project_id: "a", status: "pending", consumed_at: null, expires_at: "2026-11-30T00:00:00Z" },
        { project_id: "a", status: "approved", consumed_at: null, expires_at: "2026-11-30T00:00:00Z" },
        { project_id: "b", status: "approved", consumed_at: null, expires_at: "2026-11-30T00:00:00Z" },
        { project_id: null, status: "approved", consumed_at: null, expires_at: "2026-11-30T00:00:00Z" },
      ],
      NOW,
    );
    expect(m.get("a")).toBe("pending");
    expect(m.get("b")).toBe("approved");
    expect(m.size).toBe(2);
  });

  it("una aprobada vencida o ya usada no habilita", () => {
    const m = termsByProject(
      [
        { project_id: "a", status: "approved", consumed_at: null, expires_at: "2026-11-24T00:00:00Z" },
        { project_id: "b", status: "approved", consumed_at: "2026-11-24T00:00:00Z", expires_at: "2026-11-30T00:00:00Z" },
        { project_id: "c", status: "rejected", consumed_at: null, expires_at: "2026-11-30T00:00:00Z" },
      ],
      NOW,
    );
    expect([m.get("a"), m.get("b"), m.get("c")]).toEqual(["none", "none", "none"]);
  });
});

describe("actionTarget", () => {
  const ctx = {
    leadId: LEAD,
    demoIds: ["d0", "d1"],
    projects: [
      { id: "p1", status: "in_progress", terms: "none" as const },
      { id: "p2", status: "proposal", terms: "pending" as const },
    ],
  };

  it("las condiciones se firman acá, con el proyecto que las espera", () => {
    expect(actionTarget({ key: "approve_terms", title: "", demoIndex: null }, ctx)).toEqual({ type: "terms", projectId: "p2" });
  });

  it("lo de la demo lleva a la demo que corresponde", () => {
    expect(actionTarget({ key: "approve", title: "", demoIndex: 1 }, ctx)).toEqual({
      type: "link",
      href: "/demos/d1",
      label: "Revisar y aprobar la demo",
    });
    expect(actionTarget({ key: "send", title: "", demoIndex: 0 }, ctx)).toMatchObject({ href: "/demos/d0" });
  });

  it("sin demo a la que ir no inventa un link", () => {
    expect(actionTarget({ key: "approve", title: "", demoIndex: null }, ctx)).toEqual({ type: "none" });
    expect(actionTarget({ key: "approve", title: "", demoIndex: 5 }, ctx)).toEqual({ type: "none" });
  });

  it("contestar abre la pestaña Conversación en el formulario", () => {
    expect(actionTarget({ key: "answer", title: "", demoIndex: null }, ctx)).toEqual({
      type: "link",
      href: `/leads/${LEAD}?tab=conversacion#responder`,
      label: "Abrir la conversación",
    });
  });

  it("crear demo usa el título de la acción y cerrado no tiene botón", () => {
    expect(actionTarget({ key: "create_demo", title: "Crear la demo a medida", demoIndex: null }, ctx)).toEqual({
      type: "create_demo",
      label: "Crear la demo a medida",
    });
    expect(actionTarget({ key: "closed_lead", title: "", demoIndex: null }, ctx)).toEqual({ type: "none" });
  });
});

describe("eventLine", () => {
  it("traduce los eventos conocidos y omite el resto", () => {
    expect(eventLine("demo.published", {})).toBe("Demo publicada");
    expect(eventLine("lead.status_changed", { status: "won" })).toBe("Estado: Ganado");
    expect(eventLine("project.status_changed", { from: "proposal", to: "in_progress" })).toBe("Proyecto: En curso");
    expect(eventLine("lead.imported", null)).toBeNull();
    expect(eventLine("algo.raro", null)).toBeNull();
  });
});

describe("sourceLabel", () => {
  it("nombra las fuentes conocidas", () => {
    expect(sourceLabel("osm")).toBe("OpenStreetMap");
    expect(sourceLabel(null)).toBe("Origen sin dato");
    expect(sourceLabel("otra")).toBe("otra");
  });
});

describe("pointsWidth", () => {
  it("es relativo al aporte más grande", () => {
    expect(pointsWidth(45, [45, 30, 0])).toBe(100);
    expect(pointsWidth(30, [45, 30, 0])).toBe(67);
    expect(pointsWidth(0, [45])).toBe(0);
    expect(pointsWidth(10, [])).toBe(0);
  });
});

describe("conversationFact", () => {
  it("dice quién habló último", () => {
    expect(conversationFact(null)).toBe("Todavía no");
    expect(conversationFact({ direction: "inbound", whenText: "ayer 18:30" })).toBe("Respondió ayer 18:30");
    expect(conversationFact({ direction: "outbound", whenText: "hace 3 días" })).toBe("Le escribimos hace 3 días");
  });
});
