import { headers } from "next/headers";
import { Shell } from "@/components/nav";
import { requireRole } from "@/lib/auth";
import { formatDay, formatTime, localDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { SessionCard } from "@/lib/types";
import { CopyButton } from "./copy-button";

// Today's digest: one ready-made WhatsApp message per batch, listing today's
// sessions at that batch's branch. "Send" opens WhatsApp with the text filled
// in; the admin picks the batch group. No WhatsApp API needed.
export default async function Digest() {
  const me = await requireRole("owner", "branch_admin");
  const supabase = await createClient();
  const host = (await headers()).get("host");
  const appUrl = `${host?.startsWith("localhost") ? "http" : "https"}://${host}`;

  const today = localDate(new Date());
  const start = new Date(`${today}T00:00:00+05:30`).toISOString();
  const end = new Date(`${today}T23:59:59+05:30`).toISOString();

  const [{ data: sessions }, { data: batches }] = await Promise.all([
    supabase
      .from("session_cards")
      .select("*")
      .in("status", ["pending", "open", "full"])
      .gte("starts_at", start)
      .lte("starts_at", end)
      .order("starts_at"),
    supabase.from("batches").select("id, name, branch_id, whatsapp_group_label, branches(name)").order("name"),
  ]);

  const list = (sessions ?? []) as SessionCard[];

  return (
    <Shell me={me}>
      <h1 className="text-xl font-semibold">Today&apos;s digest</h1>
      <p className="mt-1 text-sm text-slate-600">
        {formatDay(new Date().toISOString())}. Tap Send for each batch, then pick its WhatsApp group.
      </p>
      <div className="mt-6 space-y-4">
        {(batches ?? []).map((b) => {
          const branchSessions = list.filter((s) => s.branch_id === b.branch_id);
          const branchName = (b.branches as unknown as { name: string } | null)?.name ?? "";
          const lines = branchSessions.map(
            (s) =>
              `${s.subject_name} · ${s.topic_name} · ${s.faculty_name} · ${formatTime(s.starts_at)} · ${s.participant_count}/${s.cap} joined`,
          );
          const message = [
            `*Today's doubt sessions, ${branchName}*`,
            "",
            ...(lines.length ? lines : ["No sessions booked yet. Be the first to start one."]),
            "",
            `Join or start one: ${appUrl}/sessions`,
          ].join("\n");
          return (
            <div key={b.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{b.name}</h2>
                  <p className="text-xs text-slate-500">
                    {branchName} · group: {b.whatsapp_group_label ?? "not set"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <CopyButton text={message} />
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(message)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg bg-[#25D366] px-4 py-2 text-sm font-medium text-white"
                  >
                    Send
                  </a>
                </div>
              </div>
              <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 font-sans text-sm text-slate-700">
                {message}
              </pre>
            </div>
          );
        })}
        {!batches?.length && <p className="text-sm text-slate-500">No batches set up yet.</p>}
      </div>
    </Shell>
  );
}
