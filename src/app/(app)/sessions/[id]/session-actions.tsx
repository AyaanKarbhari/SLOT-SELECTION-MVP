"use client";

import { useActionState, useState, useTransition } from "react";
import { joinSession, leaveSession } from "@/app/actions";
import { fieldClass, FormMessage, SubmitButton } from "@/components/ui";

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
    <form onSubmit={submit} className="sq bg-surface p-4 [--sq-r:16px] md:p-5">
      <input type="hidden" name="session_id" value={sessionId} />
      <label htmlFor="question" className="text-body font-semibold text-ink">
        Join with your question
      </label>
      <p className="mt-0.5 mb-3 text-meta text-ink-2">Keep it to this session&apos;s topic.</p>
      <textarea
        id="question"
        name="question"
        rows={2}
        required
        className={`${fieldClass} resize-y`}
        placeholder="Which part do you want covered?"
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
      />
      <div className="mt-3">
        <SubmitButton busy={submitting} className="w-full sm:w-auto">
          Join session
        </SubmitButton>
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
