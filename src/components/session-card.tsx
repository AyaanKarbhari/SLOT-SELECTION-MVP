import Link from "next/link";
import { formatSlot, topicPath } from "@/lib/format";
import type { SessionCard } from "@/lib/types";
import { StatusBadge } from "./ui";

export function SessionCardView({ s }: { s: SessionCard }) {
  const seatsLeft = Math.max(s.cap - s.participant_count, 0);
  return (
    <Link
      href={`/sessions/${s.id}`}
      className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-brand/40 hover:shadow"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">{topicPath(s)}</p>
          <h3 className="mt-0.5 font-semibold">{s.topic_name}</h3>
          <p className="mt-1 text-sm text-slate-600">
            {s.faculty_name} · {formatSlot(s.starts_at, s.ends_at)}
          </p>
          <p className="text-sm text-slate-500">
            {s.branch_name}
            {s.room ? ` · ${s.room}` : ""}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <StatusBadge status={s.status} />
          {s.i_joined && <span className="text-xs font-medium text-brand">You&apos;re in</span>}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 text-sm">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full bg-brand" style={{ width: `${(s.participant_count / s.cap) * 100}%` }} />
        </div>
        <span className="text-slate-600">
          {s.participant_count}/{s.cap} joined{seatsLeft > 0 && ["open", "pending"].includes(s.status) ? ` · ${seatsLeft} left` : ""}
        </span>
      </div>
    </Link>
  );
}
