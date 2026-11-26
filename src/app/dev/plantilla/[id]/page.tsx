import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DemoRenderer } from "@/components/demo/render";
import { requireAdmin } from "@/lib/auth";
import { initialContent, templateById } from "@/lib/demos/templates";

/**
 * Una plantilla con el contenido de partida de su rubro (sin datos de ningún negocio), a pantalla completa.
 * Solo en desarrollo: de acá sale la captura `thumb.jpg` que el panel muestra en las vidrieras de las demos con plantilla.
 */
export default function TemplatePreview({ params }: { params: Promise<{ id: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense fallback={<p className="p-8 text-sm">Cargando…</p>}>
      <Preview params={params} />
    </Suspense>
  );
}

async function Preview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdmin();
  const t = templateById(id);
  if (!t) notFound();
  const content = initialContent({ business_name: t.label, category: t.categories[0], city: null, phone: null, address: null }, t);
  return <DemoRenderer template={t.id} content={content} />;
}
