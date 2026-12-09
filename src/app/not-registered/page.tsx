import { signOut } from "@/app/actions";

export default function NotRegistered() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-lg font-semibold">This number isn&apos;t registered</h1>
        <p className="mt-2 text-sm text-slate-600">
          Ask your institute to add your phone number, then sign in again.
        </p>
        <form action={signOut} className="mt-4">
          <button className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Sign out</button>
        </form>
      </div>
    </main>
  );
}
