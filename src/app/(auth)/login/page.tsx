import { Suspense } from "react";
import { Brand } from "@/components/dashboard/brand";
import { FormField } from "@/components/dashboard/form-field";
import { panelFont } from "@/components/dashboard/font";
import { login } from "./actions";
import { SubmitButton } from "./submit-button";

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
    <main className={`${panelFont.variable} trm grid min-h-screen place-items-center px-4 py-10`}>
      <div className="w-full max-w-[380px] overflow-hidden rounded-frame border border-line bg-surface">
        <div className="flex h-14 items-center bg-toldo px-6 text-white">
          <Brand />
        </div>
        <Suspense>
          <LoginForm searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginForm({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const message = error ? (errors[error] ?? errors.invalid) : null;
  return (
    <form action={login} className="grid gap-4 px-6 pt-5 pb-6">
      <h1 className="text-xl font-bold tracking-[-0.01em]">Entrar al panel</h1>
      {message && (
        <p id="login-error" role="alert" className="rounded-control border border-danger-line bg-danger-bg px-3 py-2 text-sm font-semibold text-danger">
          {message}
        </p>
      )}
      <FormField id="email" label="Email">
        <input name="email" type="email" autoComplete="username" required className="field" aria-errormessage={message ? "login-error" : undefined} />
      </FormField>
      <FormField id="password" label="Contraseña">
        <input name="password" type="password" autoComplete="current-password" required className="field" />
      </FormField>
      <SubmitButton />
    </form>
  );
}
