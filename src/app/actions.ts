"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { localDate } from "@/lib/format";
import type { ActionResult, Slot } from "@/lib/types";

// Every rule (caps, cutoffs, approval, one session per slot) is enforced by
// the database functions. These actions pass the form through and show the
// database's message if it refuses.

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

function refreshAll() {
  revalidatePath("/sessions");
  revalidatePath("/my");
  revalidatePath("/faculty");
}

export async function getSlots(facultyId: string): Promise<{ slots: Slot[]; error?: string }> {
  const supabase = await createClient();
  const from = new Date();
  const to = new Date(from.getTime() + 14 * 24 * 60 * 60 * 1000);
  const { data, error } = await supabase.rpc("faculty_slots", {
    p_faculty: facultyId,
    p_from: localDate(from),
    p_to: localDate(to),
  });
  if (error) return { slots: [], error: error.message };
  return { slots: (data ?? []) as Slot[] };
}

export async function createSession(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_session", {
    p_faculty: text(form, "faculty_id"),
    p_topic: text(form, "topic_id"),
    p_starts_at: text(form, "starts_at"),
    p_question: text(form, "question"),
  });
  if (error) return { error: error.message };
  refreshAll();
  redirect(`/sessions/${data}`);
}

export async function joinSession(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const id = text(form, "session_id");
  const { error } = await supabase.rpc("join_session", { p_session: id, p_question: text(form, "question") });
  if (error) return { error: error.message };
  refreshAll();
  revalidatePath(`/sessions/${id}`);
  return { ok: true };
}

export async function leaveSession(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const id = text(form, "session_id");
  const { error } = await supabase.rpc("leave_session", { p_session: id });
  if (error) return { error: error.message };
  refreshAll();
  revalidatePath(`/sessions/${id}`);
  return { ok: true };
}

export async function decideSession(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("decide_session", {
    p_session: text(form, "session_id"),
    p_approve: text(form, "decision") === "approve",
    p_reason: text(form, "reason") || null,
  });
  if (error) return { error: error.message };
  refreshAll();
  return { ok: true };
}

export async function cancelSession(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_session", {
    p_session: text(form, "session_id"),
    p_reason: text(form, "reason"),
  });
  if (error) return { error: error.message };
  refreshAll();
  return { ok: true };
}

export async function markAttendance(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_attendance", {
    p_session: text(form, "session_id"),
    p_student: text(form, "student_id"),
    p_present: text(form, "present") === "true",
  });
  if (error) return { error: error.message };
  revalidatePath("/faculty");
  return { ok: true };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
