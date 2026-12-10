"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { buttonClass, fieldClass } from "@/components/ui";

// Supabase Auth stores phones as country code + number, digits only.
function normalise(input: string) {
  const digits = input.replace(/\D/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
}

export function LoginForm() {
  const supabase = createClient();
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({ phone: `+${normalise(phone)}` });
    setBusy(false);
    if (error) return setError(error.message);
    setStep("code");
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.verifyOtp({ phone: `+${normalise(phone)}`, token: code, type: "sms" });
    if (error) {
      setBusy(false);
      return setError(error.message);
    }
    // Link this login to the member record the institute created.
    await supabase.rpc("claim_member");
    router.replace("/");
    router.refresh();
  }

  const input = `${fieldClass} mt-1.5`;
  const button = buttonClass("primary", "mt-5 w-full");

  return step === "phone" ? (
    <form onSubmit={sendCode} className="mt-6">
      <label className="text-meta font-medium text-ink" htmlFor="phone">
        Phone number
      </label>
      <div className="flex items-center gap-2">
        <span className="sq mt-1.5 bg-page px-3.5 py-3 text-body text-ink-2 [--sq-r:12px]">+91</span>
        <input
          id="phone"
          className={input}
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="98765 43210"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
        />
      </div>
      {error && <p role="alert" className="mt-2 text-meta text-stop">{error}</p>}
      <button className={button} disabled={busy}>
        {busy ? "Sending…" : "Send code"}
      </button>
    </form>
  ) : (
    <form onSubmit={verify} className="mt-6">
      <label className="text-meta font-medium text-ink" htmlFor="code">
        Code sent to +{normalise(phone)}
      </label>
      <input
        id="code"
        className={input}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        required
      />
      {error && <p role="alert" className="mt-2 text-meta text-stop">{error}</p>}
      <button className={button} disabled={busy}>
        {busy ? "Checking…" : "Sign in"}
      </button>
      <button type="button" onClick={() => setStep("phone")} className={buttonClass("quiet", "mt-2 w-full")}>
        Use a different number
      </button>
    </form>
  );
}
