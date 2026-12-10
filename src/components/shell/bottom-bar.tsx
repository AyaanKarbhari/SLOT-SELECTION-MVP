"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Role } from "@/lib/types";
import { navFor } from "./nav-items";

const isTyping = (el: Element | null) =>
  !!el && (el.matches("input:not([type=checkbox]):not([type=radio]), textarea, select") || (el as HTMLElement).isContentEditable);

/**
 * Phone tab bar. Sits above the iPhone home indicator and above Safari's own
 * bar in all three iOS 26 layouts (Compact, Bottom, Top) via the bottom
 * safe-area inset. Hides while the on-screen keyboard is open, then nudges the
 * page when the keyboard closes, which works around iOS 26 leaving fixed bars
 * a few pixels out of place after typing.
 */
export function BottomBar({ role }: { role: Role }) {
  const path = usePathname();
  const items = navFor(role);
  const [keyboard, setKeyboard] = useState(false);

  useEffect(() => {
    const vv = window.visualViewport;
    const update = () => {
      const shrunk = vv ? window.innerHeight - vv.height > 150 : false;
      setKeyboard(shrunk || isTyping(document.activeElement));
    };
    const onFocusOut = () => {
      // Wait for the keyboard to finish closing, then re-sync the layout.
      window.setTimeout(() => {
        update();
        window.scrollTo(window.scrollX, window.scrollY);
      }, 120);
    };
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", onFocusOut);
    vv?.addEventListener("resize", update);
    return () => {
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", onFocusOut);
      vv?.removeEventListener("resize", update);
    };
  }, []);

  return (
    <nav
      aria-label="Main"
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] transition-transform duration-200 ease-out md:hidden ${
        keyboard ? "translate-y-full" : "translate-y-0"
      }`}
    >
      <ul className="mx-auto flex max-w-lg pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
        {items.map((item) => {
          const active = item.match(path);
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 pt-1.5 pb-1 text-label leading-tight ${
                  active ? "font-semibold text-accent" : "text-ink-2"
                }`}
              >
                <Icon aria-hidden className="size-[22px]" strokeWidth={active ? 2.25 : 1.75} />
                <span className="max-w-full truncate">{item.short ?? item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
