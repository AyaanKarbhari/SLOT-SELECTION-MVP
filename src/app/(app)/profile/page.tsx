import { LogOut } from "lucide-react";
import { signOut } from "@/app/actions";
import { PageHeader } from "@/components/page-header";
import { getShellData } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const roleLabel = {
  student: "Student",
  faculty: "Faculty",
  owner: "Owner",
  branch_admin: "Branch admin",
  super_admin: "Super admin",
} as const;

export default async function Profile() {
  const { me, instituteName } = await getShellData();
  const supabase = await createClient();
  const { data: branch } = me.home_branch_id
    ? await supabase.from("branches").select("name").eq("id", me.home_branch_id).maybeSingle()
    : { data: null };

  const rows: [string, string][] = [
    ["Name", me.full_name],
    ["Role", roleLabel[me.role]],
    ["Institute", instituteName],
    ["Home branch", (branch?.name as string | undefined) ?? "Not set"],
  ];

  return (
    <>
      <PageHeader title="Profile" subtitle="Ask your institute to change any of these details." />
      <dl className="sq divide-y divide-line bg-surface [--sq-r:16px]">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 px-4 py-3.5 md:px-5">
            <dt className="text-meta text-ink-2">{label}</dt>
            <dd className="text-body font-medium text-ink [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
      <form action={signOut} className="mt-6">
        <button type="submit" className="sq inline-flex min-h-11 items-center gap-2 bg-stop-tint px-4 text-body font-medium text-stop [--sq-r:12px]">
          <LogOut aria-hidden className="size-5" />
          Sign out
        </button>
      </form>
    </>
  );
}
