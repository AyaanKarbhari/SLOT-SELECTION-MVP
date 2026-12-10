"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { signOut } from "@/app/actions";
import type { Member } from "@/lib/types";
import { navFor } from "./nav-items";

const roleLabel: Record<Member["role"], string> = {
  student: "Student",
  faculty: "Faculty",
  owner: "Owner",
  branch_admin: "Branch admin",
  super_admin: "Super admin",
};

export function Sidebar({
  me,
  instituteName,
  initiallyCollapsed,
}: {
  me: Member;
  instituteName: string;
  initiallyCollapsed: boolean;
}) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(initiallyCollapsed);
  const items = navFor(me.role);

  function toggle() {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `sidebar=${next ? "collapsed" : "open"}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <aside
      className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface transition-[width] duration-200 ease-out md:flex ${
        collapsed ? "w-[76px]" : "w-64"
      }`}
    >
      <div className={`flex items-start gap-2 px-4 pt-6 pb-5 ${collapsed ? "justify-center" : "justify-between"}`}>
        {!collapsed && (
          <div className="min-w-0">
            <p className="font-serif text-heading font-semibold leading-snug text-ink [overflow-wrap:anywhere]">
              {instituteName}
            </p>
            <p className="mt-0.5 text-label text-ink-2">Doubt sessions</p>
          </div>
        )}
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="sq grid size-11 shrink-0 place-items-center text-ink-2 [--sq-r:10px] hover:bg-page"
        >
          {collapsed ? <PanelLeftOpen className="size-5" aria-hidden /> : <PanelLeftClose className="size-5" aria-hidden />}
        </button>
      </div>

      <nav aria-label="Main" className="flex-1 space-y-1 px-3">
        {items.map((item) => {
          const active = item.match(path);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              aria-current={active ? "page" : undefined}
              className={`sq flex min-h-11 items-center gap-3 px-3 text-body transition-colors duration-150 [--sq-r:10px] ${
                collapsed ? "justify-center" : ""
              } ${active ? "bg-selected font-medium text-accent" : "text-ink-2 hover:bg-page hover:text-ink"}`}
            >
              <Icon aria-hidden className="size-5 shrink-0" strokeWidth={active ? 2.25 : 1.75} />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className={`border-t border-line p-3 ${collapsed ? "flex justify-center" : ""}`}>
        {!collapsed && (
          <div className="px-3 pb-2">
            <p className="truncate text-meta font-medium text-ink">{me.full_name}</p>
            <p className="text-label text-ink-2">{roleLabel[me.role]}</p>
          </div>
        )}
        <form action={signOut}>
          <button
            type="submit"
            title="Sign out"
            className={`sq flex min-h-11 items-center gap-3 px-3 text-meta text-ink-2 [--sq-r:10px] hover:bg-page hover:text-ink ${
              collapsed ? "justify-center" : "w-full"
            }`}
          >
            <LogOut aria-hidden className="size-5" strokeWidth={1.75} />
            {!collapsed && "Sign out"}
          </button>
        </form>
      </div>
    </aside>
  );
}
