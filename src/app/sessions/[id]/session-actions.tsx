"use client";

import { useActionState } from "react";
import { joinSession, leaveSession } from "@/app/actions";
import { FormMessage, SubmitButton } from "@/components/ui";

export function JoinForm({ sessionId }: { sessionId: string }) {
  const [state, action] = useActionState(joinSession, undefined);
  return (
    <form action={action} className="rounded-2xl border border-slate-200 bg-white p-4">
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
      />
      <div className="mt-3">
        <SubmitButton>Join session</SubmitButton>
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
