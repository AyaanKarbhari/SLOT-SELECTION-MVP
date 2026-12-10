import { headers } from "next/headers";
import { Send } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { buttonClass } from "@/components/styles";
import { requireRole } from "@/lib/auth";
import { formatDay, formatTime, localDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { SessionCard } from "@/lib/types";
import { CopyButton } from "./copy-button";

// Today's digest: one ready-made WhatsApp message per batch, listing today's
// sessions at that batch's branch. "Send" opens WhatsApp with the text filled
// in; the admin picks the batch group. No WhatsApp API needed.
export default async function Digest() {
  await requireRole("owner", "branch_admin");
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
    <>
      <PageHeader
        title="Today's digest"
        subtitle={`${formatDay(new Date().toISOString())}. Send each batch its message, then pick the batch's WhatsApp group.`}
      />
      <div className="grid gap-3 md:gap-4">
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
            <article key={b.id} className="sq bg-surface p-4 [--sq-r:16px] md:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-serif text-card font-semibold text-ink">{b.name}</h2>
                  <p className="text-meta text-ink-2">
                    {branchName} · WhatsApp group: {b.whatsapp_group_label ?? "not set"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <CopyButton text={message} />
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(message)}`}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonClass("primary")}
                  >
                    <Send aria-hidden className="size-4" />
                    Send
                  </a>
                </div>
              </div>
              <pre className="sq mt-4 bg-page p-3.5 font-sans text-meta whitespace-pre-wrap text-ink [overflow-wrap:anywhere] [--sq-r:12px]">
                {message}
              </pre>
            </article>
          );
        })}
        {!batches?.length && <p className="text-meta text-ink-2">No batches set up yet.</p>}
      </div>
    </>
  );
}
