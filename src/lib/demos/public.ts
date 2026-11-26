/** Lectura pública de una demo publicada por su token (link /d/[token]). Sin sesión: solo llama a `get_published_demo`. */
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import type { Database } from "@/types/database";
import { parseDemoContent, type DemoContent } from "./content";

export type PublishedDemo = { template: string | null; content: unknown; design_spec?: unknown; custom_page?: string | null };

/** Una sola consulta por request aunque la pidan la página y sus metadatos. */
export const fetchPublishedDemo = cache(async (token: string): Promise<PublishedDemo | null> => {
  if (token.length < 20 || token.length > 100) return null;
  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { data } = await supabase.rpc("get_published_demo", { p_token: token });
  return (data as PublishedDemo | null) ?? null;
});

export type PreviewText = { title: string; description: string; name: string; tagline: string; place: string };

/**
 * Texto de la vista previa que muestran WhatsApp y el mail al pegar el link: el nombre del negocio
 * en vez de un título genérico. Sale solo del contenido aprobado de la demo.
 */
export function previewText(raw: unknown): PreviewText {
  const c: DemoContent = parseDemoContent(raw);
  const name = c.businessName || "Tu negocio";
  const tagline = c.tagline.slice(0, 90);
  const place = c.address.split(",").slice(-1)[0]?.trim() ?? "";
  return {
    name,
    tagline,
    place,
    title: `${name} · Propuesta de sitio web`,
    description: tagline ? `${tagline}. Una propuesta de sitio para ${name}, para ver desde el celular.` : `Una propuesta de sitio para ${name}, para ver desde el celular.`,
  };
}
