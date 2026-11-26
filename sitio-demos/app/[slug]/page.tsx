import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DemoRenderer } from "@/components/demo/render";
import { previewText } from "@/lib/demos/public";
import { EMPTY_SLUG } from "@/lib/demos/site";
import { siteDemo, siteParams } from "../../lib/data";
import NotFound from "../not-found";
import { ViewBeacon } from "./view-beacon";

export const dynamicParams = false;

export function generateStaticParams() {
  return siteParams();
}

/** WhatsApp y el mail arman la vista previa con esto: nombre del negocio y su frase, nunca datos fuera de la demo aprobada. */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const demo = siteDemo(slug);
  if (!demo) return {};
  const p = previewText(demo.content);
  return {
    title: p.title,
    description: p.description,
    openGraph: { type: "website", title: p.title, description: p.description, locale: "es_AR", url: `/${slug}/` },
  };
}

export default async function DemoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const demo = siteDemo(slug);
  if (!demo) return slug === EMPTY_SLUG ? <NotFound /> : notFound();
  return (
    <>
      <DemoRenderer template={demo.template} content={demo.content} designSpec={demo.design_spec} customPage={demo.custom_page} />
      <ViewBeacon slug={slug} />
    </>
  );
}
