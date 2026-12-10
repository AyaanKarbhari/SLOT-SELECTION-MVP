import { CircleCheck, Clock, Info, XCircle } from "lucide-react";
import type { SessionCard } from "@/lib/types";

/** One mark per seat, filled as students join. Long caps fall back to a bar. */
export function SeatMeter({ taken, cap }: { taken: number; cap: number }) {
  const label = `${taken} of ${cap} seats taken`;
  if (cap > 12) {
    return (
      <div role="img" aria-label={label} className="sq-native h-2.5 w-full max-w-48 overflow-hidden rounded-full bg-selected">
        <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(taken / cap, 1) * 100}%` }} />
      </div>
    );
  }
  return (
    <div role="img" aria-label={label} className="flex gap-[3px]">
      {Array.from({ length: cap }, (_, i) => (
        <span key={i} className={`sq sq-native size-3 [--sq-r:3px] ${i < taken ? "bg-accent" : "bg-selected"}`} />
      ))}
    </div>
  );
}

/** Status written as plain words. Colour is never the only signal. */
export function StatusLine({ s, compact = false }: { s: SessionCard; compact?: boolean }) {
  const left = Math.max(s.cap - s.participant_count, 0);
  const row = "flex items-start gap-1.5 text-meta font-medium";

  switch (s.status) {
    case "open":
    case "full":
      return (
        <div className={compact ? "flex flex-wrap items-center gap-x-3 gap-y-1.5" : "space-y-1.5"}>
          <SeatMeter taken={s.participant_count} cap={s.cap} />
          {s.status === "full" || left === 0 ? (
            <p className={`${row} text-ink-2`}>Full</p>
          ) : (
            <p className={`${row} text-ok`}>
              {left} of {s.cap} {s.cap === 1 ? "seat" : "seats"} left
            </p>
          )}
        </div>
      );
    case "pending":
      return (
        <p className={`${row} text-wait`}>
          <Clock aria-hidden className="mt-0.5 size-4 shrink-0" />
          Waiting for {s.faculty_name} to approve
        </p>
      );
    case "cancelled":
      return (
        <p className={`${row} text-stop`}>
          <XCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            Cancelled{s.reject_reason ? `: ${s.reject_reason}` : ""}
          </span>
        </p>
      );
    case "rejected":
      return (
        <p className={`${row} text-stop`}>
          <XCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            Not approved{s.reject_reason ? `: ${s.reject_reason}` : ""}
          </span>
        </p>
      );
    case "expired":
      return (
        <p className={`${row} text-ink-2`}>
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          Not approved in time
        </p>
      );
    case "completed":
      return (
        <p className={`${row} text-ink-2`}>
          <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
          Completed
        </p>
      );
  }
}

/** Times are struck through when a session won't happen. */
export const isOff = (s: SessionCard) => ["cancelled", "rejected", "expired"].includes(s.status);
