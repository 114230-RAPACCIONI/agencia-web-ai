import { Suspense } from "react";
import { Search } from "lucide-react";
import { MobileNav, Sidebar } from "@/components/dashboard/sidebar";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../(auth)/login/actions";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <p className="p-8 text-sm text-muted-foreground" role="status">
          Cargando…
        </p>
      }
    >
      <Shell>{children}</Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  const { user } = await requireAdmin();
  const email = user.email ?? "";
  return (
    <div className="min-h-screen p-0 md:p-4">
      <div className="mx-auto flex min-h-screen max-w-[1680px] overflow-hidden border-[var(--glass-edge)] bg-white/30 md:min-h-[calc(100vh-2rem)] md:rounded-[32px] md:border md:shadow-[0_40px_80px_-50px_rgba(110,70,45,0.55)] md:backdrop-blur-xl">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-[88px] items-center justify-between gap-3 px-4 md:px-8">
            <form action="/leads" role="search" className="relative min-w-0 flex-1 sm:flex-none">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <input
                name="q"
                type="search"
                placeholder="Buscar prospecto…"
                aria-label="Buscar prospecto"
                className="field rounded-full pl-10 sm:w-72"
              />
            </form>
            <form
              action={logout}
              className="panel flex items-center gap-3 rounded-full py-1.5 pl-1.5 pr-2"
            >
              <span
                aria-hidden
                className="flex size-9 items-center justify-center rounded-full bg-[image:var(--grad-copper)] text-sm font-medium uppercase text-white"
              >
                {email.charAt(0)}
              </span>
              <span className="hidden max-w-48 truncate text-sm font-medium sm:block">
                {email}
              </span>
              <Button type="submit" variant="ghost" size="sm" className="rounded-full">
                Salir
              </Button>
            </form>
          </header>
          <MobileNav />
          <main className="min-w-0 flex-1 px-4 pb-10 pt-2 md:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
