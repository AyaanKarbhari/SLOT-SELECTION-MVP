// Class strings shared by server and client components.

export type Variant = "primary" | "secondary" | "quiet" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-accent-hover",
  secondary: "bg-selected text-accent hover:bg-[#dde6f1]",
  quiet: "bg-transparent text-ink-2 hover:bg-page",
  danger: "bg-stop-tint text-stop hover:bg-[#f9e0dc]",
};

/** Class string for buttons and button-styled links. Always at least 44px tall. */
export function buttonClass(variant: Variant = "primary", extra = "") {
  return `sq inline-flex min-h-11 items-center justify-center gap-2 px-4 text-body font-medium transition-colors duration-150 disabled:opacity-60 [--sq-r:12px] ${variants[variant]} ${extra}`;
}

/** Shared look for text inputs, selects and text areas. */
export const fieldClass =
  "sq w-full bg-page px-3.5 py-3 text-body text-ink placeholder:text-hint [--sq-r:12px] focus:bg-white focus:outline-none focus:shadow-[inset_0_0_0_2px_var(--color-accent)]";
