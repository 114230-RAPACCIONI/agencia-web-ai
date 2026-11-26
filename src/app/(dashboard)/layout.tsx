import { Suspense } from "react";
import { Topbar } from "@/components/dashboard/topbar";
import { panelFont } from "@/components/dashboard/font";
import { requireAdmin } from "@/lib/auth";
import { toAnswer, unsentRows } from "@/lib/ui/nav";
import { logout } from "../(auth)/login/actions";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`${panelFont.variable} trm flex min-h-screen flex-col`}>
      <Suspense
        fallback={
          <>
            <div className="h-14 bg-toldo" />
            <p className="px-8 pt-6 text-sm text-ink-2 max-md:px-4" role="status">
              Cargando…
            </p>
          </>
        }
      >
        <Shell>{children}</Shell>
      </Suspense>
    </div>
  );
}

type Supabase = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

/** Contadores del toldo. Si una consulta falla, ese contador no se muestra. */
async function navCounts(supabase: Supabase) {
  const [demos, messages, terms, thread, unsent, sendAps, unconfirmed] = await Promise.all([
    supabase.from("demos").select("id", { count: "exact", head: true }).in("status", ["pending_approval", "approved"]),
    supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("direction", "outbound")
      .eq("status", "pending_approval"),
    supabase
      .from("approvals")
      .select("id", { count: "exact", head: true })
      .eq("kind", "accept_terms")
      .eq("status", "pending")
      .is("consumed_at", null),
    supabase
      .from("messages")
      .select("direction,status,created_at,sent_at,handled_at,conversations(lead_id)")
      .in("status", ["sent", "received"])
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase
      .from("messages")
      .select("id,status,created_at,followup_number,conversations(lead_id)")
      .eq("direction", "outbound")
      .eq("status", "pending_approval")
      .limit(1000),
    supabase.from("approvals").select("message_id,status").eq("kind", "send_message").is("consumed_at", null).in("status", ["pending", "approved"]),
    // Mandados sin confirmar que salieron: esperan el "¿Salió?" en Aprobaciones.
    supabase.from("messages").select("id", { count: "exact", head: true }).eq("direction", "outbound").eq("status", "sent").is("confirmed_at", null),
  ]);
  return {
    approvals:
      demos.error || messages.error || terms.error || unconfirmed.error
        ? undefined
        : (demos.count ?? 0) + (messages.count ?? 0) + (terms.count ?? 0) + (unconfirmed.count ?? 0),
    conversations:
      thread.error || unsent.error || sendAps.error
        ? undefined
        : toAnswer(
            (thread.data ?? []).map((m) => ({ ...m, lead_id: m.conversations?.lead_id })),
            unsentRows(unsent.data ?? [], sendAps.data ?? []),
          ).size,
  };
}

async function Shell({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireAdmin();
  const counts = await navCounts(supabase);
  return (
    <>
      <a
        href="#contenido"
        className="sr-only z-30 rounded-control bg-action font-semibold text-ink focus:not-sr-only focus:fixed focus:top-1.5 focus:left-2 focus:px-4 focus:py-3"
      >
        Saltar al contenido
      </a>
      <Topbar counts={counts} email={user.email ?? ""} logout={logout} />
      <main id="contenido" className="mx-auto w-full max-w-[1520px] min-w-0 flex-1 px-8 pt-6 pb-10 max-md:px-4 max-md:pt-4">
        {children}
      </main>
    </>
  );
}
