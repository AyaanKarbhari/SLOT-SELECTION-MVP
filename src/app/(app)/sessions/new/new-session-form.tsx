"use client";

import Link from "next/link";
import { useActionState, useMemo, useState, useTransition } from "react";
import { ArrowRight, ChevronDown, Users } from "lucide-react";
import { createSession, getSlots } from "@/app/actions";
import { fieldClass, FormMessage, SubmitButton } from "@/components/ui";
import { formatDay, formatSlot, formatTime, localDate } from "@/lib/format";
import type { FacultyTopic, SessionCard, Slot } from "@/lib/types";

type Props = {
  faculty: { id: string; full_name: string }[];
  branches: { id: string; name: string }[];
  topics: FacultyTopic[];
  openSessions: SessionCard[];
};

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="sq bg-surface p-4 [--sq-r:16px] md:p-5">
      <h2 className="mb-3 flex items-center gap-2.5 text-body font-semibold text-ink">
        <span aria-hidden className="sq sq-native grid size-6 place-items-center bg-selected text-label font-semibold text-accent [--sq-r:7px]">
          {n}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...props} className={`${fieldClass} cursor-pointer appearance-none pr-10`} />
      <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-ink-2" />
    </div>
  );
}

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

  return (
    <form onSubmit={submit} className="space-y-3 md:space-y-4">
      <Step n={1} title="Faculty">
        <label htmlFor="faculty" className="sr-only">
          Faculty
        </label>
        <Select id="faculty" name="faculty_id" value={facultyId} onChange={(e) => chooseFaculty(e.target.value)} required>
          <option value="">Choose a faculty member</option>
          {faculty.map((f) => (
            <option key={f.id} value={f.id}>
              {f.full_name}
            </option>
          ))}
        </Select>
      </Step>

      {facultyId && (
        <Step n={2} title="Topic">
          <label htmlFor="topic" className="sr-only">
            Topic
          </label>
          <Select id="topic" name="topic_id" value={topicId} onChange={(e) => setTopicId(e.target.value)} required>
            <option value="">Choose a topic</option>
            {facultyTopics.map((t) => (
              <option key={t.topic_id} value={t.topic_id}>
                {t.subject_name} · {t.chapter_name} · {t.topic_name}
              </option>
            ))}
          </Select>
          {facultyTopics.length === 0 && (
            <p className="mt-2 text-meta text-ink-2">This faculty member hasn&apos;t picked any topics yet.</p>
          )}

          {sameTopic.length > 0 && (
            <div className="sq mt-3 bg-selected p-3.5 [--sq-r:12px]">
              <p className="flex items-center gap-2 text-meta font-medium text-accent">
                <Users aria-hidden className="size-4" />
                Sessions on this topic still have seats
              </p>
              <ul className="mt-2 space-y-1">
                {sameTopic.map((s) => (
                  <li key={s.id}>
                    <Link href={`/sessions/${s.id}`} className="inline-flex min-h-9 items-center gap-1.5 text-meta text-accent underline-offset-2 hover:underline">
                      {s.faculty_name}, {formatSlot(s.starts_at, s.ends_at)} · {s.cap - s.participant_count} left
                      <ArrowRight aria-hidden className="size-4" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Step>
      )}

      {facultyId && topicId && (
        <Step n={3} title="Slot">
          {loading && <p className="text-meta text-ink-2">Loading free slots…</p>}
          {slotError && <p className="text-meta text-stop">{slotError}</p>}
          {!loading && !slotError && slots.length === 0 && (
            <p className="text-meta text-ink-2">No free slots in the coming week.</p>
          )}
          <div className="space-y-4">
            {byDay.map((daySlots) => (
              <div key={daySlots[0].starts_at}>
                <p className="mb-2 text-label font-medium text-ink-2">
                  <span className="text-ink">{formatDay(daySlots[0].starts_at)}</span>
                  {" · "}
                  {[...new Set(daySlots.map((s) => branchName(s.branch_id)))].join(", ")}
                </p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                  {daySlots.map((s) => {
                    const chosen = slot?.starts_at === s.starts_at;
                    return s.session_id ? (
                      <Link
                        key={s.starts_at}
                        href={`/sessions/${s.session_id}`}
                        title="Another topic holds this slot"
                        className="sq flex min-h-11 flex-col items-center justify-center bg-page text-meta text-hint line-through decoration-1 [--sq-r:10px]"
                      >
                        {formatTime(s.starts_at)}
                      </Link>
                    ) : (
                      <button
                        key={s.starts_at}
                        type="button"
                        aria-pressed={chosen}
                        onClick={() => setSlot(s)}
                        className={`sq min-h-11 text-meta font-medium transition-colors duration-150 [--sq-r:10px] ${
                          chosen ? "bg-accent text-white" : "bg-page text-ink hover:bg-selected"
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
        </Step>
      )}

      {slot && (
        <Step n={4} title="Your question">
          <label htmlFor="question" className="sr-only">
            Your question
          </label>
          <textarea
            id="question"
            name="question"
            rows={3}
            className={`${fieldClass} resize-y`}
            placeholder="Which part are you stuck on?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            required
          />
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <SubmitButton busy={submitting} className="w-full sm:w-auto">
              Open session
            </SubmitButton>
            <span className="text-meta text-ink-2">
              {formatSlot(slot.starts_at, slot.ends_at)} · {branchName(slot.branch_id)}
            </span>
          </div>
          <FormMessage state={state} />
        </Step>
      )}
    </form>
  );
}
