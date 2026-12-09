import { notFound } from "next/navigation";
import { Shell } from "@/components/nav";
import { StatusBadge } from "@/components/ui";
import { getMe } from "@/lib/auth";
import { formatSlot, topicPath } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { ParticipantCard, SessionCard } from "@/lib/types";
import { JoinForm, LeaveForm } from "./session-actions";

export default async function SessionDetail({ params }: PageProps<"/sessions/[id]">) {
  const { id } = await params;
  const me = await getMe();
  const supabase = await createClient();
  const [{ data: session }, { data: participants }] = await Promise.all([
    supabase.from("session_cards").select("*").eq("id", id).maybeSingle(),
    supabase.from("participant_cards").select("*").eq("session_id", id).order("joined_at"),
  ]);
  if (!session) notFound();
  const s = session as SessionCard;
  const people = (participants ?? []) as ParticipantCard[];
  const live = ["pending", "open", "full"].includes(s.status) && new Date(s.starts_at) > new Date();
  const canJoin = me.role === "student" && live && !s.i_joined && s.status !== "full";

  return (
    <Shell me={me}>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">{topicPath(s)}</p>
            <h1 className="mt-0.5 text-xl font-semibold">{s.topic_name}</h1>
          </div>
          <StatusBadge status={s.status} />
        </div>
        <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">Faculty</dt>
            <dd className="font-medium">{s.faculty_name}</dd>
          </div>
          <div>
            <dt className="text-slate-500">When</dt>
            <dd className="font-medium">{formatSlot(s.starts_at, s.ends_at)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Where</dt>
            <dd className="font-medium">
              {s.branch_name}
              {s.room ? ` · ${s.room}` : ""}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Seats</dt>
            <dd className="font-medium">
              {s.participant_count} of {s.cap} taken
            </dd>
          </div>
        </dl>
        {s.status === "pending" && (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            Waiting for {s.faculty_name} to approve. You can still join; everyone is told when it&apos;s decided.
          </p>
        )}
        {s.reject_reason && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">Reason: {s.reject_reason}</p>
        )}
      </div>

      <h2 className="mt-6 font-semibold">Questions ({people.length})</h2>
      <ul className="mt-2 space-y-2">
        {people.map((p) => (
          <li key={p.student_id} className="rounded-xl border border-slate-200 bg-white p-3 text-sm">
            <span className="font-medium">
              {p.first_name}
              {p.student_id === s.owner_id && <span className="ml-2 text-xs text-slate-500">started this</span>}
            </span>
            <p className="mt-1 text-slate-700">{p.question}</p>
          </li>
        ))}
      </ul>

      <div className="mt-6">
        {canJoin && <JoinForm sessionId={s.id} />}
        {me.role === "student" && s.i_joined && live && <LeaveForm sessionId={s.id} />}
        {me.role === "student" && !s.i_joined && s.status === "full" && (
          <p className="text-sm text-slate-600">This session is full.</p>
        )}
      </div>
    </Shell>
  );
}
