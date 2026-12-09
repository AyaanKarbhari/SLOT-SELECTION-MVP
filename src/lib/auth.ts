import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Member, Role } from "./types";

/** The signed-in member, or a redirect to /login (or /not-registered). */
export const getMe = cache(async (): Promise<Member> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const { data: member } = await supabase
    .from("members")
    .select("id, institute_id, full_name, role, home_branch_id")
    .eq("user_id", data.claims.sub)
    .maybeSingle();

  if (!member) redirect("/not-registered");
  return member as Member;
});

export async function requireRole(...roles: Role[]) {
  const me = await getMe();
  if (!roles.includes(me.role)) redirect("/");
  return me;
}

export function homeFor(role: Role) {
  if (role === "student") return "/sessions";
  if (role === "faculty") return "/faculty";
  return "/admin";
}
