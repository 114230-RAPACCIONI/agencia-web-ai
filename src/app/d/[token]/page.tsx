import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DemoRenderer } from "@/components/demo/render";
import type { Database } from "@/types/database";

export const metadata: Metadata = {
  title: "Propuesta de sitio web",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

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
  // Cliente anónimo sin sesión: solo puede llamar a la función de lectura pública.
  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { data } = await supabase.rpc("get_published_demo", { p_token: token });
  const demo = data as { template: string | null; content: unknown; design_spec?: unknown } | null;
  if (!demo) notFound();
  // Las vistas previas de WhatsApp/mail y los buscadores no cuentan como apertura.
  const ua = (await headers()).get("user-agent") ?? "";
  if (ua && !BOT.test(ua)) await supabase.rpc("record_demo_view", { p_token: token });
  return <DemoRenderer template={demo.template} content={demo.content} designSpec={demo.design_spec} />;
}
