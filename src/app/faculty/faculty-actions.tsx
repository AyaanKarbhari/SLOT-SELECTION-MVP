"use client";

import { useActionState, useState } from "react";
import { cancelSession, decideSession, markAttendance } from "@/app/actions";
import { FormMessage, SubmitButton } from "@/components/ui";

const input = "mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";

export function DecisionForm({ sessionId }: { sessionId: string }) {
  const [state, action] = useActionState(decideSession, undefined);
  const [rejecting, setRejecting] = useState(false);
  return (
    <form action={action} className="mt-3 border-t border-slate-100 pt-3">
      <input type="hidden" name="session_id" value={sessionId} />
      {rejecting && <input name="reason" className={input} placeholder="Reason, and another slot if you can" required />}
      <div className="mt-2 flex gap-2">
        {rejecting ? (
          <>
            <SubmitButton variant="danger" name="decision" value="reject">
              Reject
            </SubmitButton>
            <button type="button" className="text-sm text-slate-500" onClick={() => setRejecting(false)}>
              Back
            </button>
          </>
        ) : (
          <>
            <SubmitButton name="decision" value="approve">
              Approve
            </SubmitButton>
            <button
              type="button"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
              onClick={() => setRejecting(true)}
            >
              Reject…
            </button>
          </>
        )}
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function CancelForm({ sessionId }: { sessionId: string }) {
  const [state, action] = useActionState(cancelSession, undefined);
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-3 text-sm text-red-700">
        Cancel session…
      </button>
    );
  }
  return (
    <form action={action} className="mt-3 border-t border-slate-100 pt-3">
      <input type="hidden" name="session_id" value={sessionId} />
      <input name="reason" className={input} placeholder="Reason for students" required />
      <div className="mt-2 flex gap-2">
        <SubmitButton variant="danger">Cancel session</SubmitButton>
        <button type="button" className="text-sm text-slate-500" onClick={() => setOpen(false)}>
          Keep it
        </button>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function AttendanceButtons({
  sessionId,
  studentId,
  current,
}: {
  sessionId: string;
  studentId: string;
  current: "present" | "absent" | null;
}) {
  const [state, action] = useActionState(markAttendance, undefined);
  const style = (on: boolean) =>
    `rounded-md px-2 py-1 text-xs ring-1 ${on ? "bg-slate-800 text-white ring-slate-800" : "bg-white text-slate-600 ring-slate-300"}`;
  return (
    <form action={action} className="flex shrink-0 flex-col items-end">
      <input type="hidden" name="session_id" value={sessionId} />
      <input type="hidden" name="student_id" value={studentId} />
      <div className="flex gap-1">
        <button name="present" value="true" className={style(current === "present")}>
          Present
        </button>
        <button name="present" value="false" className={style(current === "absent")}>
          Absent
        </button>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
