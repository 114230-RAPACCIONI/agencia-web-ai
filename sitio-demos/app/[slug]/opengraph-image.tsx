import { demoOgImage, OG_ALT, OG_SIZE } from "@/lib/demos/og-image";
import { siteDemo, siteParams } from "../../lib/data";

export const alt = OG_ALT;
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return siteParams();
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const demo = siteDemo(slug);
  if (!demo) return new Response("No encontrada", { status: 404 });
  return demoOgImage(demo);
}
