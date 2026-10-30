import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Refresca la sesión y redirige a /login si no hay usuario. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(list) {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );
  // Solo una compuerta de navegación: verifica la firma del JWT sin ir a la red. La decisión real
  // (usuario vigente + admin) la toma requireAdmin con getUser, y la RLS en la base.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims ?? null;
  const isLogin = request.nextUrl.pathname.startsWith("/login");
  // Las demos publicadas se ven sin sesión; la base solo entrega las vigentes.
  const isPublicDemo = request.nextUrl.pathname.startsWith("/d/");
  // El cron no tiene sesión: la ruta se protege sola con CRON_SECRET.
  const isCron = request.nextUrl.pathname.startsWith("/api/cron/");
  if (!user && !isLogin && !isPublicDemo && !isCron) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (user && isLogin) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return response;
}
