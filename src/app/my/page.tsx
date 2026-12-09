import { Shell } from "@/components/nav";
import { SessionCardView } from "@/components/session-card";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { SessionCard } from "@/lib/types";

export default async function MySessions() {
  const me = await requireRole("student");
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
    <Shell me={me}>
      <h1 className="text-xl font-semibold">My sessions</h1>
      <h2 className="mt-6 text-sm font-medium uppercase tracking-wide text-slate-500">Upcoming</h2>
      <div className="mt-2 space-y-3">
        {upcoming.map((s) => <SessionCardView key={s.id} s={s} />)}
        {!upcoming.length && <p className="text-sm text-slate-500">Nothing booked yet.</p>}
      </div>
      <h2 className="mt-8 text-sm font-medium uppercase tracking-wide text-slate-500">Past</h2>
      <div className="mt-2 space-y-3">
        {past.map((s) => <SessionCardView key={s.id} s={s} />)}
        {!past.length && <p className="text-sm text-slate-500">No past sessions.</p>}
      </div>
    </Shell>
  );
}
