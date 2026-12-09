import Link from "next/link";
import { signOut } from "@/app/actions";
import type { Member } from "@/lib/types";

const links: Record<string, { href: string; label: string }[]> = {
  student: [
    { href: "/sessions", label: "Open sessions" },
    { href: "/sessions/new", label: "Start a session" },
    { href: "/my", label: "My sessions" },
  ],
  faculty: [{ href: "/faculty", label: "My sessions" }],
  owner: [{ href: "/admin", label: "Today's digest" }],
  branch_admin: [{ href: "/admin", label: "Today's digest" }],
};

export function Shell({ me, children }: { me: Member; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between gap-4">
          <span className="font-semibold">Doubt Sessions</span>
          <form action={signOut} className="flex items-center gap-3 text-sm text-slate-500">
            <span className="hidden sm:inline">{me.full_name}</span>
            <button className="rounded-md px-2 py-1 hover:bg-slate-100" type="submit">
              Sign out
            </button>
          </form>
        </div>
        <nav className="mt-2 flex gap-1 overflow-x-auto text-sm">
          {(links[me.role] ?? []).map((l) => (
            <Link key={l.href} href={l.href} className="whitespace-nowrap rounded-md px-3 py-1.5 text-slate-600 hover:bg-slate-100">
              {l.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
