import { PageHeader } from "@/components/page-header";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { FacultyTopic, SessionCard } from "@/lib/types";
import { NewSessionForm } from "./new-session-form";

export default async function NewSession() {
  await requireRole("student");
  const supabase = await createClient();
  const [{ data: faculty }, { data: branches }, { data: topics }, { data: open }] = await Promise.all([
    supabase.from("directory").select("id, full_name").eq("role", "faculty").order("full_name"),
    supabase.from("branches").select("id, name").order("name"),
    supabase
      .from("faculty_topic_cards")
      .select("*")
      .order("subject_name")
      .order("chapter_name")
      .order("sort"),
    supabase
      .from("session_cards")
      .select("*")
      .in("status", ["pending", "open"])
      .gt("starts_at", new Date().toISOString())
      .order("starts_at"),
  ]);

  return (
    <>
      <PageHeader title="Start a session" subtitle="Pick a faculty member, a topic and a free 30-minute slot." />
      <NewSessionForm
        faculty={faculty ?? []}
        branches={branches ?? []}
        topics={(topics ?? []) as FacultyTopic[]}
        openSessions={(open ?? []) as SessionCard[]}
      />
    </>
  );
}
