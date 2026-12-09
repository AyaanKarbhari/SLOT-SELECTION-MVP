import { Shell } from "@/components/nav";
import { StatusBadge } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { formatDay, formatTime, localDate, topicPath } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { ParticipantCard, SessionCard } from "@/lib/types";
import { AttendanceButtons, CancelForm, DecisionForm } from "./faculty-actions";

export default async function FacultySessions() {
  const me = await requireRole("faculty");
  const supabase = await createClient();
  // Keep pending sessions honest before showing them.
  await supabase.rpc("expire_stale_sessions", { p_faculty: me.id });

  const startOfToday = new Date(`${localDate(new Date())}T00:00:00+05:30`).toISOString();
  const { data } = await supabase
    .from("session_cards")
    .select("*")
    .eq("faculty_id", me.id)
    .gte("starts_at", startOfToday)
    .order("starts_at");
  const sessions = (data ?? []) as SessionCard[];

  const { data: people } = sessions.length
    ? await supabase
        .from("participant_cards")
        .select("*")
        .in("session_id", sessions.map((s) => s.id))
        .order("joined_at")
    : { data: [] };
  const bySession = new Map<string, ParticipantCard[]>();
  for (const p of (people ?? []) as ParticipantCard[]) {
    bySession.set(p.session_id, [...(bySession.get(p.session_id) ?? []), p]);
  }

  const pending = sessions.filter((s) => s.status === "pending");
  const rest = sessions.filter((s) => s.status !== "pending");
  const now = new Date();

  const card = (s: SessionCard) => {
    const started = new Date(s.starts_at) <= now;
    const list = bySession.get(s.id) ?? [];
    return (
      <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-slate-500">
              {formatDay(s.starts_at)} · {formatTime(s.starts_at)} · {s.branch_name}
              {s.room ? ` · ${s.room}` : ""}
            </p>
            <h3 className="font-semibold">{s.topic_name}</h3>
            <p className="text-xs text-slate-500">{topicPath(s)}</p>
          </div>
          <div className="text-right">
            <StatusBadge status={s.status} />
            <p className="mt-1 text-xs text-slate-500">
              {s.participant_count}/{s.cap} students
            </p>
          </div>
        </div>
        <ul className="mt-3 divide-y divide-slate-100 text-sm">
          {list.map((p) => (
            <li key={p.student_id} className="flex items-start justify-between gap-3 py-2">
              <div>
                <span className="font-medium">{p.first_name}</span>
                <p className="text-slate-700">{p.question}</p>
              </div>
              {started && ["open", "full", "completed"].includes(s.status) && (
                <AttendanceButtons sessionId={s.id} studentId={p.student_id} current={p.attendance} />
              )}
            </li>
          ))}
        </ul>
        {s.status === "pending" && <DecisionForm sessionId={s.id} />}
        {["open", "full"].includes(s.status) && !started && <CancelForm sessionId={s.id} />}
      </div>
    );
  };

  return (
    <Shell me={me}>
      <h1 className="text-xl font-semibold">My doubt sessions</h1>
      {pending.length > 0 && (
        <>
          <h2 className="mt-6 text-sm font-medium uppercase tracking-wide text-amber-700">
            Waiting for your approval ({pending.length})
          </h2>
          <div className="mt-2 space-y-3">{pending.map(card)}</div>
        </>
      )}
      <h2 className="mt-6 text-sm font-medium uppercase tracking-wide text-slate-500">Today and upcoming</h2>
      <div className="mt-2 space-y-3">
        {rest.map(card)}
        {!rest.length && <p className="text-sm text-slate-500">No sessions booked yet.</p>}
      </div>
    </Shell>
  );
}
