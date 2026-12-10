import { signOut } from "@/app/actions";
import { buttonClass } from "@/components/styles";

export default function NotRegistered() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="sq max-w-sm bg-surface p-6 text-center [--sq-r:20px]">
        <h1 className="font-serif text-heading-lg font-semibold">This number isn&apos;t registered</h1>
        <p className="mt-2 text-meta text-ink-2">Ask your institute to add your phone number, then sign in again.</p>
        <form action={signOut} className="mt-5">
          <button className={buttonClass("secondary")}>Sign out</button>
        </form>
      </div>
    </main>
  );
}
