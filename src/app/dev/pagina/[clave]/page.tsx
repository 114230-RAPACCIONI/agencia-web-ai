import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DemoRenderer } from "@/components/demo/render";
import { requireAdmin } from "@/lib/auth";

/**
 * La página a medida de una clave con el contenido de su demo, a pantalla completa y sin contar visitas.
 * Solo en desarrollo: de acá sale la captura `thumb.jpg` que el panel muestra en las vidrieras.
 */
export default function CustomPagePreview({ params }: { params: Promise<{ clave: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense fallback={<p className="p-8 text-sm">Cargando…</p>}>
      <Preview params={params} />
    </Suspense>
  );
}

async function Preview({ params }: { params: Promise<{ clave: string }> }) {
  const { clave } = await params;
  const { supabase } = await requireAdmin();
  const { data: demo } = await supabase
    .from("demos")
    .select("template, content, design_spec, custom_page")
    .eq("custom_page", clave)
    .maybeSingle();
  if (!demo) notFound();
  return <DemoRenderer template={demo.template} content={demo.content} designSpec={demo.design_spec} customPage={demo.custom_page} />;
}
