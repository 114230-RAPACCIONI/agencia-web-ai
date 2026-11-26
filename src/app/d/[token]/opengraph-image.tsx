import { ImageResponse } from "next/og";
import { customPageMeta } from "@/components/demo/custom/metas";
import { parseDesignSpec } from "@/lib/demos/design-spec";
import { fetchPublishedDemo, previewText } from "@/lib/demos/public";

export const alt = "Vista previa de la propuesta de sitio web";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const NEUTRAL = { bg: "#f4efe6", ink: "#1f1b16", accent: "#a8481f" };

/** Imagen de la vista previa en WhatsApp/mail: el nombre del negocio grande, con la paleta de su demo si la tiene. */
export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const demo = await fetchPublishedDemo(token);
  if (!demo) return new Response("No encontrada", { status: 404 });
  const p = previewText(demo.content);
  const spec = demo.design_spec ? parseDesignSpec(demo.design_spec) : null;
  const c = customPageMeta(demo.custom_page)?.signature.palette ?? (spec?.ok ? spec.spec.palette : NEUTRAL);
  const nameSize = p.name.length > 34 ? 72 : p.name.length > 20 ? 96 : 124;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: c.bg,
          color: c.ink,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, letterSpacing: 2, textTransform: "uppercase" }}>
          <div style={{ width: 18, height: 18, borderRadius: 9, background: c.accent }} />
          Propuesta de sitio web
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: nameSize, fontWeight: 700, lineHeight: 1.02, letterSpacing: -2 }}>{p.name}</div>
          {p.tagline && <div style={{ fontSize: 40, lineHeight: 1.25, opacity: 0.8 }}>{p.tagline}</div>}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, opacity: 0.75 }}>
          <span>{p.place}</span>
          <span style={{ color: c.accent, opacity: 1 }}>Ver desde el celular →</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
