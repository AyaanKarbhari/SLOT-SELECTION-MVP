"use client";

import { useFormStatus } from "react-dom";
import { buttonClass, type Variant } from "./styles";

export { buttonClass, fieldClass } from "./styles";

export function SubmitButton({
  children,
  variant = "primary",
  name,
  value,
  busy,
  className = "",
}: {
  children: React.ReactNode;
  variant?: Variant;
  name?: string;
  value?: string;
  /** Pass when the form submits through onSubmit rather than a form action. */
  busy?: boolean;
  className?: string;
}) {
  const status = useFormStatus();
  const pending = busy ?? status.pending;
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={buttonClass(variant, className)}>
      {pending ? "Working…" : children}
    </button>
  );
}

export function FormMessage({ state }: { state: { error?: string; ok?: boolean } | undefined }) {
  if (!state?.error) return null;
  return (
    <p role="alert" className="mt-3 text-meta text-stop">
      {state.error}
    </p>
  );
}
