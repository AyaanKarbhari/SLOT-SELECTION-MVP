import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-[max(1rem,env(safe-area-inset-left))] py-[max(1.5rem,env(safe-area-inset-top))]">
      <div className="sq w-full max-w-sm bg-surface p-6 [--sq-r:20px] md:p-8">
        <h1 className="font-serif text-title font-semibold text-ink">Doubt sessions</h1>
        <p className="mt-1.5 text-meta text-ink-2">Sign in with the phone number your institute has on file.</p>
        <LoginForm />
      </div>
    </main>
  );
}
