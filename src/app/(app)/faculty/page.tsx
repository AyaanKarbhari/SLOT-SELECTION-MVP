import { PageHeader } from "@/components/page-header";
import { isOff, StatusLine } from "@/components/session-status";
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
      <article key={s.id} className="sq bg-surface p-4 [--sq-r:16px] md:p-5">
        <p className="text-meta text-ink-2">
          <span className={`font-semibold text-ink ${isOff(s) ? "line-through decoration-1" : ""}`}>
            {formatDay(s.starts_at)}, {formatTime(s.starts_at)}
          </span>
          {" · "}
          {s.branch_name}
          {s.room ? ` · ${s.room}` : ""}
        </p>
        <h3 className="mt-1 font-serif text-card font-semibold text-ink">{s.topic_name}</h3>
        <p className="text-label text-ink-2">{topicPath(s)}</p>
        <div className="mt-3">
          <StatusLine s={s} compact />
        </div>
        <ul className="mt-4 divide-y divide-line border-t border-line">
          {list.map((p) => (
            <li key={p.student_id} className="flex flex-wrap items-start justify-between gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-meta font-semibold text-ink">{p.first_name}</p>
                <p className="text-body text-ink [overflow-wrap:anywhere]">{p.question}</p>
              </div>
              {started && ["open", "full", "completed"].includes(s.status) && (
                <AttendanceButtons sessionId={s.id} studentId={p.student_id} current={p.attendance} />
              )}
            </li>
          ))}
        </ul>
        {s.status === "pending" && <DecisionForm sessionId={s.id} />}
        {["open", "full"].includes(s.status) && !started && <CancelForm sessionId={s.id} />}
      </article>
    );
  };

  return (
    <>
      <PageHeader title="My doubt sessions" subtitle="Today and upcoming" />
      {pending.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 flex items-center gap-2 font-serif text-heading font-semibold text-ink md:text-heading-lg">
            Waiting for your approval
            <span className="font-sans text-meta font-normal text-ink-2">({pending.length})</span>
          </h2>
          <div className="grid gap-3 md:gap-4">{pending.map(card)}</div>
        </section>
      )}
      <h2 className="mb-3 font-serif text-heading font-semibold text-ink md:text-heading-lg">Booked sessions</h2>
      <div className="grid gap-3 md:gap-4">
        {rest.map(card)}
        {!rest.length && (
          <p className="sq bg-surface px-5 py-6 text-body text-ink-2 [--sq-r:16px]">No sessions booked yet.</p>
        )}
      </div>
    </>
  );
}
