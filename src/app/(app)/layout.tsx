import { cookies } from "next/headers";
import { Shell } from "@/components/shell/shell";
import { getShellData } from "@/lib/auth";

// Every signed-in page shares this shell: a sidebar on laptops and tablets,
// a bottom tab bar on phones.
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [{ me, instituteName }, cookieStore] = await Promise.all([getShellData(), cookies()]);
  const collapsed = cookieStore.get("sidebar")?.value === "collapsed";
  return (
    <Shell me={me} instituteName={instituteName} collapsed={collapsed}>
      {children}
    </Shell>
  );
}
