import { Suspense } from "react";
import { BrandMark } from "@/components/dashboard/sidebar";
import { Button } from "@/components/ui/button";
import { login } from "./actions";

const errors: Record<string, string> = {
  invalid: "Email o contraseña incorrectos.",
  forbidden: "Esa cuenta no tiene acceso.",
};

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <Suspense>
      <LoginForm searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginForm({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form
        action={login}
        className="panel w-full max-w-sm space-y-5 p-8"
      >
        <div className="flex items-center gap-3">
          <BrandMark />
          <h1 className="text-xl font-semibold tracking-tight">Agencia Web AI</h1>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {errors[error] ?? errors.invalid}
          </p>
        )}
        <label className="block space-y-1 text-sm">
          <span>Email</span>
          <input
            name="email"
            type="email"
            autoComplete="username"
            required
            className="field"
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span>Contraseña</span>
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="field"
          />
        </label>
        <Button type="submit" className="w-full">
          Entrar
        </Button>
      </form>
    </main>
  );
}
