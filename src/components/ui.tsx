"use client";

import { useFormStatus } from "react-dom";
import type { SessionStatus } from "@/lib/types";

export function SubmitButton({
  children,
  variant = "primary",
  name,
  value,
  busy,
}: {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "danger";
  name?: string;
  value?: string;
  /** Pass when the form submits through onSubmit rather than a form action. */
  busy?: boolean;
}) {
  const status = useFormStatus();
  const pending = busy ?? status.pending;
  const styles = {
    primary: "bg-brand text-white hover:bg-blue-800",
    secondary: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
    danger: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
  }[variant];
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={`rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50 ${styles}`}
    >
      {pending ? "Working…" : children}
    </button>
  );
}

export function FormMessage({ state }: { state: { error?: string; ok?: boolean } | undefined }) {
  if (!state?.error) return null;
  return <p className="mt-2 text-sm text-red-700">{state.error}</p>;
}

const statusStyles: Record<SessionStatus, [string, string]> = {
  pending: ["Awaiting approval", "bg-amber-50 text-amber-800 ring-amber-200"],
  open: ["Open", "bg-emerald-50 text-emerald-800 ring-emerald-200"],
  full: ["Full", "bg-slate-100 text-slate-700 ring-slate-200"],
  completed: ["Completed", "bg-slate-100 text-slate-600 ring-slate-200"],
  cancelled: ["Cancelled", "bg-red-50 text-red-700 ring-red-200"],
  rejected: ["Rejected", "bg-red-50 text-red-700 ring-red-200"],
  expired: ["Expired", "bg-slate-100 text-slate-600 ring-slate-200"],
};

export function StatusBadge({ status }: { status: SessionStatus }) {
  const [label, style] = statusStyles[status];
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${style}`}>{label}</span>;
}
