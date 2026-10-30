import { NextResponse, type NextRequest } from "next/server";
import { createRateLimiter } from "@/lib/rate-limit";
import { updateSession } from "@/lib/supabase/proxy";

// Links de demo: 30 pedidos por minuto por IP frenan el barrido de tokens y la carga abusiva.
const demoLimit = createRateLimiter(30, 60_000);

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/d/")) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "desconocida";
    const { ok, retryAfter } = demoLimit(ip);
    if (!ok) {
      return new NextResponse("Demasiados intentos. Probá de nuevo en un minuto.", {
        status: 429,
        headers: { "Retry-After": String(retryAfter), "Cache-Control": "no-store" },
      });
    }
  }
  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|demo-assets/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
