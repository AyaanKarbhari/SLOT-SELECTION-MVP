import Link from "next/link";
import { Plus } from "lucide-react";
import { BranchFilter, SubjectFilter } from "@/components/filters";
import { PageHeader } from "@/components/page-header";
import { SessionCardView } from "@/components/session-card";
import { buttonClass } from "@/components/styles";
import { requireRole } from "@/lib/auth";
import { parseSubjects } from "@/lib/subject-filter";
import { createClient } from "@/lib/supabase/server";
import type { SessionCard } from "@/lib/types";

export default async function OpenSessions({ searchParams }: PageProps<"/sessions">) {
  const me = await requireRole("student");
  const params = await searchParams;
  const supabase = await createClient();

  const [{ data: subjects }, { data: branches }] = await Promise.all([
    supabase.from("syllabus_nodes").select("id, name").eq("level", "subject").order("sort"),
    supabase.from("branches").select("id, name").order("name"),
  ]);
  const subjectList = (subjects ?? []) as { id: string; name: string }[];
  const selected = parseSubjects(
    typeof params.subjects === "string" ? params.subjects : undefined,
    subjectList.map((s) => s.id),
  );
  const branch = typeof params.branch === "string" ? params.branch : (me.home_branch_id ?? "all");

  let query = supabase
    .from("session_cards")
    .select("*")
    .in("status", ["pending", "open", "full"])
    .gt("starts_at", new Date().toISOString())
    .order("starts_at");
  if (selected !== "all") query = query.in("subject_id", selected);
  if (branch !== "all") query = query.eq("branch_id", branch);
  const { data } = await query;
  const sessions = (data ?? []) as SessionCard[];

  return (
    <>
      <PageHeader
        title="Open sessions"
        subtitle="Join a session on your topic before starting a new one."
        action={
          <Link href="/sessions/new" className={buttonClass("primary", "max-md:!hidden")}>
            <Plus aria-hidden className="size-5" />
            Start a session
          </Link>
        }
      />

      <div className="mb-5 flex gap-2">
        <SubjectFilter subjects={subjectList} selected={selected} />
        <BranchFilter branches={(branches ?? []) as { id: string; name: string }[]} selected={branch} />
      </div>

      <div className="grid gap-3 md:gap-4 xl:grid-cols-2">
        {sessions.map((s) => (
          <SessionCardView key={s.id} s={s} />
        ))}
      </div>

      {sessions.length === 0 && (
        <div className="sq bg-surface px-6 py-10 text-center [--sq-r:16px]">
          <p className="font-serif text-heading font-semibold">No open sessions here yet</p>
          <p className="mx-auto mt-1 max-w-sm text-meta text-ink-2">
            Start one on your topic and others can join you.
          </p>
          <Link href="/sessions/new" className={buttonClass("primary", "mt-5")}>
            Start a session
          </Link>
        </div>
      )}
    </>
  );
}
