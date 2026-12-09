"use client";

import Link from "next/link";
import { useActionState, useMemo, useState, useTransition } from "react";
import { createSession, getSlots } from "@/app/actions";
import { FormMessage, SubmitButton } from "@/components/ui";
import { formatDay, formatSlot, formatTime, localDate } from "@/lib/format";
import type { FacultyTopic, SessionCard, Slot } from "@/lib/types";

type Props = {
  faculty: { id: string; full_name: string }[];
  branches: { id: string; name: string }[];
  topics: FacultyTopic[];
  openSessions: SessionCard[];
};

export function NewSessionForm({ faculty, branches, topics, openSessions }: Props) {
  const [facultyId, setFacultyId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [slot, setSlot] = useState<Slot | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotError, setSlotError] = useState<string>();
  const [question, setQuestion] = useState("");
  const [loading, startLoading] = useTransition();
  const [state, action] = useActionState(createSession, undefined);
  const [submitting, startSubmit] = useTransition();
  const branchName = (id: string) => branches.find((b) => b.id === id)?.name ?? "";

  // Submit without React's automatic form reset, so an error (for example
  // "slot just taken") keeps the student's choices and question on screen.
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startSubmit(() => action(data));
  }

  const facultyTopics = topics.filter((t) => t.faculty_id === facultyId);
  const sameTopic = openSessions.filter((s) => s.topic_id === topicId && s.participant_count < s.cap);

  function chooseFaculty(id: string) {
    setFacultyId(id);
    setTopicId("");
    setSlot(null);
    setSlots([]);
    setSlotError(undefined);
    if (!id) return;
    startLoading(async () => {
      const result = await getSlots(id);
      setSlots(result.slots);
      setSlotError(result.error);
    });
  }

  const byDay = useMemo(() => {
    const groups = new Map<string, Slot[]>();
    for (const s of slots) {
      const key = localDate(s.starts_at);
      groups.set(key, [...(groups.get(key) ?? []), s]);
    }
    return [...groups.values()];
  }, [slots]);

  const label = "text-sm font-medium text-slate-700";
  const select = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2";

  return (
    <form onSubmit={submit} className="mt-6 space-y-6">
      <div>
        <label className={label} htmlFor="faculty">
          Faculty
        </label>
        <select
          id="faculty"
          name="faculty_id"
          className={select}
          value={facultyId}
          onChange={(e) => chooseFaculty(e.target.value)}
          required
        >
          <option value="">Choose a faculty member</option>
          {faculty.map((f) => (
            <option key={f.id} value={f.id}>
              {f.full_name}
            </option>
          ))}
        </select>
      </div>

      {facultyId && (
        <div>
          <label className={label} htmlFor="topic">
            Topic
          </label>
          <select
            id="topic"
            name="topic_id"
            className={select}
            value={topicId}
            onChange={(e) => setTopicId(e.target.value)}
            required
          >
            <option value="">Choose a topic</option>
            {facultyTopics.map((t) => (
              <option key={t.topic_id} value={t.topic_id}>
                {t.subject_name} · {t.chapter_name} · {t.topic_name}
              </option>
            ))}
          </select>
          {facultyTopics.length === 0 && (
            <p className="mt-1 text-sm text-slate-500">This faculty member hasn&apos;t picked any topics yet.</p>
          )}
        </div>
      )}

      {sameTopic.length > 0 && (
        <div className="rounded-xl border border-blue-200 bg-brand-soft p-4">
          <p className="text-sm font-medium text-blue-900">Sessions on this topic already have seats:</p>
          <ul className="mt-2 space-y-1 text-sm">
            {sameTopic.map((s) => (
              <li key={s.id}>
                <Link href={`/sessions/${s.id}`} className="text-brand underline">
                  {s.faculty_name}, {formatSlot(s.starts_at, s.ends_at)} ({s.participant_count}/{s.cap})
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {facultyId && topicId && (
        <div>
          <p className={label}>Slot</p>
          {loading && <p className="mt-2 text-sm text-slate-500">Loading free slots…</p>}
          {slotError && <p className="mt-2 text-sm text-red-700">{slotError}</p>}
          {!loading && !slotError && slots.length === 0 && (
            <p className="mt-2 text-sm text-slate-500">No slots in the next two weeks.</p>
          )}
          <div className="mt-2 space-y-4">
            {byDay.map((daySlots) => (
              <div key={daySlots[0].starts_at}>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  {formatDay(daySlots[0].starts_at)}
                  <span className="ml-2 normal-case tracking-normal text-slate-400">
                    at {[...new Set(daySlots.map((s) => branchName(s.branch_id)))].join(", ")}
                  </span>
                </p>
                <div className="mt-1 flex flex-wrap gap-2">
                  {daySlots.map((s) => {
                    const taken = Boolean(s.session_id);
                    const chosen = slot?.starts_at === s.starts_at;
                    return taken ? (
                      <Link
                        key={s.starts_at}
                        href={`/sessions/${s.session_id}`}
                        className="rounded-lg border border-dashed border-slate-300 px-3 py-1.5 text-sm text-slate-400"
                        title="Another topic holds this slot"
                      >
                        {formatTime(s.starts_at)} · taken
                      </Link>
                    ) : (
                      <button
                        key={s.starts_at}
                        type="button"
                        onClick={() => setSlot(s)}
                        className={`rounded-lg px-3 py-1.5 text-sm ring-1 ${
                          chosen ? "bg-brand text-white ring-brand" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        {formatTime(s.starts_at)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <input type="hidden" name="starts_at" value={slot?.starts_at ?? ""} />
        </div>
      )}

      {slot && (
        <div>
          <label className={label} htmlFor="question">
            Your question
          </label>
          <textarea
            id="question"
            name="question"
            rows={3}
            className={select}
            placeholder="What exactly are you stuck on?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            required
          />
          <div className="mt-4 flex items-center gap-3">
            <SubmitButton busy={submitting}>Open session</SubmitButton>
            <span className="text-sm text-slate-500">{formatSlot(slot.starts_at, slot.ends_at)}</span>
          </div>
          <FormMessage state={state} />
        </div>
      )}
    </form>
  );
}
