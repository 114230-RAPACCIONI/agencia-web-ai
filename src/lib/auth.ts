import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Exige sesión y perfil admin. La RLS sigue siendo la barrera real.
 * `cache` evita repetir las 2 consultas cuando layout y página lo piden en el mismo pedido.
 */
export const requireAdmin = cache(async function requireAdmin() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", auth.user.id)
    .single();
  if (!profile?.is_admin) {
    await supabase.auth.signOut();
    redirect("/login?error=forbidden");
  }
  return { supabase, user: auth.user };
});
