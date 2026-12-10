import type { Member } from "@/lib/types";
import { BottomBar } from "./bottom-bar";
import { Sidebar } from "./sidebar";

export function Shell({
  me,
  instituteName,
  collapsed,
  children,
}: {
  me: Member;
  instituteName: string;
  collapsed: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="md:flex">
      <Sidebar me={me} instituteName={instituteName} initiallyCollapsed={collapsed} />

      {/* Phone top bar: institute name, clear of the notch / Dynamic Island.
          Hidden on short landscape screens to leave room for content. */}
      <div className="sticky top-0 z-20 border-b border-line bg-surface pt-[env(safe-area-inset-top)] md:hidden [@media(max-height:500px)]:hidden">
        <p className="truncate py-3 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] text-label font-medium tracking-wide text-ink-2 uppercase">
          {instituteName}
        </p>
      </div>

      <main className="min-w-0 flex-1 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-10">
        <div className="mx-auto w-full max-w-3xl pt-5 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] md:mx-0 md:max-w-5xl md:px-10 md:pt-9 lg:px-14">
          {children}
        </div>
      </main>

      <BottomBar role={me.role} />
    </div>
  );
}
