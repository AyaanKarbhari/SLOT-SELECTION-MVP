import Link from "next/link";
import { Shell } from "@/components/nav";
import { SessionCardView } from "@/components/session-card";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { SessionCard } from "@/lib/types";

export default async function OpenSessions({ searchParams }: PageProps<"/sessions">) {
  const me = await requireRole("student");
  const params = await searchParams;
  const subject = typeof params.subject === "string" ? params.subject : "";
  const branch = typeof params.branch === "string" ? params.branch : (me.home_branch_id ?? "all");

  const supabase = await createClient();
  let query = supabase
    .from("session_cards")
    .select("*")
    .in("status", ["pending", "open", "full"])
    .gt("starts_at", new Date().toISOString())
    .order("starts_at");
  if (subject) query = query.eq("subject_id", subject);
  if (branch !== "all") query = query.eq("branch_id", branch);

  const [{ data: sessions }, { data: subjects }, { data: branches }] = await Promise.all([
    query,
    supabase.from("syllabus_nodes").select("id, name").eq("level", "subject").order("sort"),
    supabase.from("branches").select("id, name").order("name"),
  ]);

  const chip = (active: boolean) =>
    `rounded-full px-3 py-1 text-sm ring-1 ${active ? "bg-brand text-white ring-brand" : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50"}`;
  const href = (next: { subject?: string; branch?: string }) => {
    const p = new URLSearchParams({ subject: next.subject ?? subject, branch: next.branch ?? branch });
    if (!p.get("subject")) p.delete("subject");
    return `/sessions?${p}`;
  };

  return (
    <Shell me={me}>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Open sessions</h1>
        <Link href="/sessions/new" className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white">
          Start a session
        </Link>
      </div>
      <p className="mt-1 text-sm text-slate-600">Join one on your topic before starting a new one.</p>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={href({ subject: "" })} className={chip(!subject)}>
          All subjects
        </Link>
        {subjects?.map((s) => (
          <Link key={s.id} href={href({ subject: s.id })} className={chip(subject === s.id)}>
            {s.name}
          </Link>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {branches?.map((b) => (
          <Link key={b.id} href={href({ branch: b.id })} className={chip(branch === b.id)}>
            {b.name}
          </Link>
        ))}
        <Link href={href({ branch: "all" })} className={chip(branch === "all")}>
          All branches
        </Link>
      </div>

      <div className="mt-6 space-y-3">
        {(sessions as SessionCard[] | null)?.map((s) => <SessionCardView key={s.id} s={s} />)}
        {!sessions?.length && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
            No open sessions here yet.{" "}
            <Link href="/sessions/new" className="font-medium text-brand">
              Start one
            </Link>
          </div>
        )}
      </div>
    </Shell>
  );
}
