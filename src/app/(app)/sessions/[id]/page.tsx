import { notFound } from "next/navigation";
import { CalendarClock, MapPin, UserRound } from "lucide-react";
import { isOff, StatusLine } from "@/components/session-status";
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

  const facts = [
    { icon: UserRound, label: "Faculty", value: s.faculty_name },
    { icon: CalendarClock, label: "When", value: formatSlot(s.starts_at, s.ends_at), off: isOff(s) },
    { icon: MapPin, label: "Where", value: `${s.branch_name}${s.room ? ` · ${s.room}` : ""}` },
  ];

  return (
    <>
      <p className="text-label font-medium text-ink-2">{topicPath(s)}</p>
      <h1 className="mt-1 font-serif text-title font-semibold text-ink [overflow-wrap:anywhere] md:text-title-lg">
        {s.topic_name}
      </h1>

      <section className="sq mt-5 bg-surface p-4 [--sq-r:16px] md:p-5">
        <dl className="grid gap-4 sm:grid-cols-3">
          {facts.map(({ icon: Icon, label, value, off }) => (
            <div key={label} className="flex gap-3">
              <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-ink-2" strokeWidth={1.75} />
              <div className="min-w-0">
                <dt className="text-label text-ink-2">{label}</dt>
                <dd className={`text-body font-medium text-ink ${off ? "line-through decoration-1" : ""}`}>{value}</dd>
              </div>
            </div>
          ))}
        </dl>
        <div className="mt-4 border-t border-line pt-4">
          <StatusLine s={s} compact />
        </div>
      </section>

      <h2 className="mt-7 mb-3 font-serif text-heading font-semibold text-ink md:text-heading-lg">
        Questions <span className="font-sans text-meta font-normal text-ink-2">({people.length})</span>
      </h2>
      <ul className="sq divide-y divide-line bg-surface [--sq-r:16px]">
        {people.map((p) => (
          <li key={p.student_id} className="px-4 py-3.5 md:px-5">
            <p className="text-meta font-semibold text-ink">
              {p.first_name}
              {p.student_id === s.owner_id && <span className="ml-2 font-normal text-ink-2">started this session</span>}
            </p>
            <p className="mt-0.5 text-body text-ink [overflow-wrap:anywhere]">{p.question}</p>
          </li>
        ))}
        {people.length === 0 && <li className="px-4 py-3.5 text-meta text-ink-2">No questions yet.</li>}
      </ul>

      <div className="mt-6">
        {canJoin && <JoinForm sessionId={s.id} />}
        {me.role === "student" && s.i_joined && live && <LeaveForm sessionId={s.id} />}
        {me.role === "student" && !s.i_joined && s.status === "full" && live && (
          <p className="text-meta text-ink-2">This session is full. Try another slot from Start a session.</p>
        )}
      </div>
    </>
  );
}
