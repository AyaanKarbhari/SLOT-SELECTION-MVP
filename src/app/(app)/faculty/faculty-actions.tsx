"use client";

import { useActionState, useState } from "react";
import { cancelSession, decideSession, markAttendance } from "@/app/actions";
import { buttonClass, fieldClass, FormMessage, SubmitButton } from "@/components/ui";

export function DecisionForm({ sessionId }: { sessionId: string }) {
  const [state, action] = useActionState(decideSession, undefined);
  const [rejecting, setRejecting] = useState(false);
  return (
    <form action={action} className="mt-4 border-t border-line pt-4">
      <input type="hidden" name="session_id" value={sessionId} />
      {rejecting && (
        <>
          <label htmlFor={`reason-${sessionId}`} className="text-meta font-medium text-ink">
            Reason for the students
          </label>
          <input
            id={`reason-${sessionId}`}
            name="reason"
            className={`${fieldClass} mt-1.5`}
            placeholder="Add another slot they could book, if there is one"
            required
          />
        </>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {rejecting ? (
          <>
            <SubmitButton variant="danger" name="decision" value="reject">
              Reject session
            </SubmitButton>
            <button type="button" className={buttonClass("quiet")} onClick={() => setRejecting(false)}>
              Back
            </button>
          </>
        ) : (
          <>
            <SubmitButton name="decision" value="approve">
              Approve
            </SubmitButton>
            <button type="button" className={buttonClass("secondary")} onClick={() => setRejecting(true)}>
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
      <button type="button" onClick={() => setOpen(true)} className={buttonClass("quiet", "mt-3 -ml-3 text-stop")}>
        Cancel session…
      </button>
    );
  }
  return (
    <form action={action} className="mt-4 border-t border-line pt-4">
      <input type="hidden" name="session_id" value={sessionId} />
      <label htmlFor={`cancel-${sessionId}`} className="text-meta font-medium text-ink">
        Reason for the students
      </label>
      <input id={`cancel-${sessionId}`} name="reason" className={`${fieldClass} mt-1.5`} required />
      <div className="mt-3 flex flex-wrap gap-2">
        <SubmitButton variant="danger">Cancel session</SubmitButton>
        <button type="button" className={buttonClass("quiet")} onClick={() => setOpen(false)}>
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
    `sq min-h-11 px-3 text-meta font-medium [--sq-r:10px] ${on ? "bg-accent text-white" : "bg-page text-ink-2 hover:bg-selected"}`;
  return (
    <form action={action} className="flex shrink-0 flex-col items-end">
      <input type="hidden" name="session_id" value={sessionId} />
      <input type="hidden" name="student_id" value={studentId} />
      <div className="flex gap-1.5" role="group" aria-label="Attendance">
        <button name="present" value="true" aria-pressed={current === "present"} className={style(current === "present")}>
          Present
        </button>
        <button name="present" value="false" aria-pressed={current === "absent"} className={style(current === "absent")}>
          Absent
        </button>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
