import { demoOgImage, OG_ALT, OG_SIZE } from "@/lib/demos/og-image";
import { fetchPublishedDemo } from "@/lib/demos/public";

export const alt = OG_ALT;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const demo = await fetchPublishedDemo(token);
  if (!demo) return new Response("No encontrada", { status: 404 });
  return demoOgImage(demo);
}
