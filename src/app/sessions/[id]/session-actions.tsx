"use client";

import { useActionState, useState, useTransition } from "react";
import { joinSession, leaveSession } from "@/app/actions";
import { FormMessage, SubmitButton } from "@/components/ui";

export function JoinForm({ sessionId }: { sessionId: string }) {
  const [state, action] = useActionState(joinSession, undefined);
  const [question, setQuestion] = useState("");
  const [submitting, startSubmit] = useTransition();
  // No automatic reset, so the question survives an error such as "session is full".
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startSubmit(() => action(data));
  }
  return (
    <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-4">
      <input type="hidden" name="session_id" value={sessionId} />
      <label htmlFor="question" className="text-sm font-medium">
        Join with your question on this topic
      </label>
      <textarea
        id="question"
        name="question"
        rows={2}
        required
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
        placeholder="What do you want covered?"
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
      />
      <div className="mt-3">
        <SubmitButton busy={submitting}>Join session</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function LeaveForm({ sessionId }: { sessionId: string }) {
  const [state, action] = useActionState(leaveSession, undefined);
  return (
    <form action={action}>
      <input type="hidden" name="session_id" value={sessionId} />
      <SubmitButton variant="danger">Leave session</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
