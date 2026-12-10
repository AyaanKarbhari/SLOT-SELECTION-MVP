import Link from "next/link";
import { Check } from "lucide-react";
import { formatDay, formatTime, topicPath } from "@/lib/format";
import type { SessionCard } from "@/lib/types";
import { isOff, StatusLine } from "./session-status";

export function SessionCardView({ s }: { s: SessionCard }) {
  return (
    <Link
      href={`/sessions/${s.id}`}
      className="sq group block bg-surface p-4 transition-colors duration-150 [--sq-r:16px] hover:bg-[#fbfcfe] md:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-label font-medium text-ink-2">{topicPath(s)}</p>
        {s.i_joined && (
          <span className="flex shrink-0 items-center gap-1 text-label font-medium text-accent">
            <Check aria-hidden className="size-3.5" strokeWidth={2.5} />
            You&apos;re in
          </span>
        )}
      </div>
      <h3 className="mt-1 font-serif text-card font-semibold text-ink [overflow-wrap:anywhere]">{s.topic_name}</h3>
      <p className="mt-1 text-meta text-ink-2">
        {s.faculty_name} · {formatDay(s.starts_at)},{" "}
        <span className={`font-semibold text-ink ${isOff(s) ? "line-through decoration-1" : ""}`}>
          {formatTime(s.starts_at)}
        </span>
      </p>
      <p className="text-meta text-ink-2">
        {s.branch_name}
        {s.room ? ` · ${s.room}` : ""}
      </p>
      <div className="mt-3">
        <StatusLine s={s} />
      </div>
    </Link>
  );
}
