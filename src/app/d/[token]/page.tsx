import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@supabase/supabase-js";
import { DemoRenderer } from "@/components/demo/render";
import { fetchPublishedDemo, previewText } from "@/lib/demos/public";
import type { Database } from "@/types/database";

const BASE_METADATA: Metadata = {
  title: "Propuesta de sitio web",
  description: "Propuesta de sitio web.",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

/** WhatsApp y el mail arman la vista previa con esto: nombre del negocio y su frase, nunca datos fuera de la demo aprobada. */
export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params;
  const demo = await fetchPublishedDemo(token);
  if (!demo) return BASE_METADATA;
  const p = previewText(demo.content);
  return {
    ...BASE_METADATA,
    title: p.title,
    description: p.description,
    openGraph: { type: "website", title: p.title, description: p.description, locale: "es_AR" },
  };
}

const BOT = /bot|crawl|spider|preview|whatsapp|facebookexternalhit|slurp|headless|curl|wget/i;

export default function PublicDemoPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense fallback={<p className="p-8 text-sm">Cargando…</p>}>
      <Demo params={params} />
    </Suspense>
  );
}

async function Demo({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const demo = await fetchPublishedDemo(token);
  if (!demo) notFound();
  // Las vistas previas de WhatsApp/mail y los buscadores no cuentan como apertura.
  const ua = (await headers()).get("user-agent") ?? "";
  if (ua && !BOT.test(ua)) {
    const supabase = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    await supabase.rpc("record_demo_view", { p_token: token });
  }
  return (
    <DemoRenderer
      template={demo.template}
      content={demo.content}
      designSpec={demo.design_spec}
      customPage={demo.custom_page}
    />
  );
}
