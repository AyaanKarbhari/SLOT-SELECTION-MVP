import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold">Doubt Sessions</h1>
        <p className="mt-1 text-sm text-slate-600">Sign in with the phone number your institute has on file.</p>
        <LoginForm />
      </div>
    </main>
  );
}
