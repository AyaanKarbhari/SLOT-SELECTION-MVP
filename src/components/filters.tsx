"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { Check, ChevronDown, MapPin } from "lucide-react";
import { subjectLabel, toggleSubject, type SubjectSelection } from "@/lib/subject-filter";

type Option = { id: string; name: string };

function useSetParam() {
  const router = useRouter();
  const params = useSearchParams();
  return (key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const query = next.toString();
    router.push(query ? `?${query}` : "?", { scroll: false });
  };
}

const triggerClass =
  "sq flex min-h-11 min-w-0 items-center justify-between gap-2 bg-surface px-3.5 text-body font-medium text-ink [--sq-r:12px] hover:bg-[#fbfcfe]";

/**
 * Multi-select subject filter. Opens as a bottom sheet on phones and as a menu
 * under the button on larger screens. Changes apply when it closes.
 */
export function SubjectFilter({ subjects, selected }: { subjects: Option[]; selected: SubjectSelection }) {
  const setParam = useSetParam();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState<SubjectSelection>(selected);
  const allIds = subjects.map((s) => s.id);

  function open() {
    const d = dialog.current;
    const t = trigger.current;
    if (!d || !t) return;
    setDraft(selected);
    const phone = window.matchMedia("(max-width: 767px)").matches;
    d.className = phone ? sheetClass : menuClass;
    if (!phone) {
      const r = t.getBoundingClientRect();
      d.style.top = `${r.bottom + 8}px`;
      d.style.left = `${Math.min(r.left, window.innerWidth - 296)}px`;
    } else {
      d.style.top = "";
      d.style.left = "";
    }
    d.showModal();
  }

  function apply() {
    dialog.current?.close();
  }

  function onClose() {
    const value = draft === "all" ? null : draft.join(",");
    const current = selected === "all" ? null : selected.join(",");
    if (value !== current) setParam("subjects", value);
  }

  const rows: { key: string; name: string; checked: boolean }[] = [
    { key: "all", name: "All subjects", checked: draft === "all" },
    ...subjects.map((s) => ({ key: s.id, name: s.name, checked: draft !== "all" && draft.includes(s.id) })),
  ];

  return (
    <>
      <button ref={trigger} type="button" onClick={open} aria-haspopup="dialog" className={`${triggerClass} flex-1 px-3 min-[400px]:px-3.5`}>
        <span className="truncate">{subjectLabel(selected, subjects)}</span>
        <ChevronDown aria-hidden className="size-5 shrink-0 text-ink-2" />
      </button>

      <dialog
        ref={dialog}
        aria-label="Filter by subject"
        onClose={onClose}
        onClick={(e) => {
          if (e.target === dialog.current) apply();
        }}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-2 md:hidden">
          <p className="font-serif text-heading font-semibold">Subjects</p>
        </div>
        <ul className="py-1">
          {rows.map((row) => (
            <li key={row.key}>
              <label className="flex min-h-12 cursor-pointer items-center gap-3 px-5 text-body hover:bg-page md:min-h-11 md:px-4">
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={row.checked}
                  onChange={(e) => setDraft(toggleSubject(draft, row.key, e.target.checked, allIds))}
                />
                <span
                  aria-hidden
                  className={`sq sq-native grid size-5 shrink-0 place-items-center [--sq-r:5px] peer-focus-visible:ring-2 peer-focus-visible:ring-accent ${
                    row.checked ? "bg-accent text-white" : "bg-selected"
                  }`}
                >
                  {row.checked && <Check className="size-3.5" strokeWidth={3} />}
                </span>
                <span className={row.checked ? "font-medium text-ink" : "text-ink"}>{row.name}</span>
              </label>
            </li>
          ))}
        </ul>
        <div className="border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:pb-3">
          <button type="button" onClick={apply} className="sq min-h-11 w-full bg-accent px-4 font-medium text-white [--sq-r:12px]">
            Show sessions
          </button>
        </div>
      </dialog>
    </>
  );
}

// Phones: a bottom sheet with large rows. Larger screens: a menu under the button.
const sheetClass =
  "sheet m-0 mt-auto w-full max-w-none border-0 bg-surface p-0 text-ink rounded-t-[28px] [corner-shape:squircle] max-h-[85dvh] overflow-y-auto shadow-[0_-8px_30px_rgb(15_30_58/0.12)]";
const menuClass =
  "menu sq sq-native fixed m-0 w-72 border-0 bg-surface p-0 text-ink [--sq-r:14px] shadow-[0_8px_30px_rgb(15_30_58/0.14)] ring-1 ring-line";

/** Branch picker: the phone's own native picker, styled to match. */
export function BranchFilter({ branches, selected }: { branches: Option[]; selected: string }) {
  const setParam = useSetParam();
  return (
    <label className={`${triggerClass} relative max-w-[45%] shrink-0 cursor-pointer px-0`}>
      <MapPin aria-hidden className="pointer-events-none absolute left-3 size-4 shrink-0 text-ink-2 max-[399px]:hidden" />
      <span className="sr-only">Branch</span>
      <select
        value={selected}
        onChange={(e) => setParam("branch", e.target.value)}
        className="min-h-11 w-full min-w-0 cursor-pointer appearance-none truncate bg-transparent pr-10 pl-3.5 font-medium text-ink focus:outline-none min-[400px]:pl-9"
      >
        {branches.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
          </option>
        ))}
        <option value="all">All branches</option>
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3 size-5 text-ink-2" />
    </label>
  );
}
