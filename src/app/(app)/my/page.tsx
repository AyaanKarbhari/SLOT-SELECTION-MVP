import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { SessionCardView } from "@/components/session-card";
import { buttonClass } from "@/components/styles";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { SessionCard } from "@/lib/types";

export default async function MySessions() {
  await requireRole("student");
  const supabase = await createClient();
  const { data } = await supabase
    .from("session_cards")
    .select("*")
    .eq("i_joined", true)
    .order("starts_at", { ascending: false });
  const sessions = (data ?? []) as SessionCard[];
  const now = new Date();
  const upcoming = sessions.filter((s) => new Date(s.ends_at) > now).reverse();
  const past = sessions.filter((s) => new Date(s.ends_at) <= now);

  return (
    <>
      <PageHeader title="My sessions" />
      <h2 className="mb-3 font-serif text-heading font-semibold md:text-heading-lg">Upcoming</h2>
      <div className="grid gap-3 md:gap-4 xl:grid-cols-2">
        {upcoming.map((s) => (
          <SessionCardView key={s.id} s={s} />
        ))}
      </div>
      {!upcoming.length && (
        <div className="sq bg-surface px-5 py-6 [--sq-r:16px]">
          <p className="text-body text-ink-2">You haven&apos;t booked anything yet.</p>
          <Link href="/sessions" className={buttonClass("secondary", "mt-3")}>
            Browse open sessions
          </Link>
        </div>
      )}
      <h2 className="mt-8 mb-3 font-serif text-heading font-semibold md:text-heading-lg">Past</h2>
      <div className="grid gap-3 md:gap-4 xl:grid-cols-2">
        {past.map((s) => (
          <SessionCardView key={s.id} s={s} />
        ))}
      </div>
      {!past.length && <p className="text-meta text-ink-2">No past sessions.</p>}
    </>
  );
}
