import {
  CalendarCheck,
  CalendarClock,
  CirclePlus,
  LayoutList,
  MessageSquareText,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/types";

export type NavItem = {
  href: string;
  label: string;
  /** Shorter label for the phone tab bar. */
  short?: string;
  icon: LucideIcon;
  match: (path: string) => boolean;
};

const profile: NavItem = {
  href: "/profile",
  label: "Profile",
  icon: UserRound,
  match: (p) => p.startsWith("/profile"),
};

const student: NavItem[] = [
  {
    href: "/sessions",
    label: "Open sessions",
    short: "Sessions",
    icon: LayoutList,
    match: (p) => p === "/sessions" || (p.startsWith("/sessions/") && !p.startsWith("/sessions/new")),
  },
  { href: "/sessions/new", label: "Start a session", short: "Start", icon: CirclePlus, match: (p) => p.startsWith("/sessions/new") },
  { href: "/my", label: "My sessions", icon: CalendarCheck, match: (p) => p.startsWith("/my") },
  profile,
];

const faculty: NavItem[] = [
  {
    href: "/faculty",
    label: "My sessions",
    short: "Today",
    icon: CalendarClock,
    match: (p) => p.startsWith("/faculty") || p.startsWith("/sessions/"),
  },
  profile,
];

const admin: NavItem[] = [
  { href: "/admin", label: "Today's digest", short: "Digest", icon: MessageSquareText, match: (p) => p.startsWith("/admin") },
  profile,
];

export function navFor(role: Role): NavItem[] {
  if (role === "student") return student;
  if (role === "faculty") return faculty;
  return admin;
}
