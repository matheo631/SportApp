import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LogoutButton } from "@/components/nav/LogoutButton";
import { BottomNav } from "@/components/nav/BottomNav";
import { SwipeNavigation } from "@/components/nav/SwipeNavigation";
import { PageTransition } from "@/components/nav/PageTransition";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Safety net in addition to src/proxy.ts, in case the proxy is ever
  // bypassed or misconfigured.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <header className="flex items-center justify-between border-b border-border px-5 py-4">
        <span className="text-lg font-bold tracking-tight">
          Sport<span className="text-accent-green">App</span>
        </span>
        <LogoutButton />
      </header>
      <SwipeNavigation>
        <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-6">
          <PageTransition>{children}</PageTransition>
        </main>
      </SwipeNavigation>
      <BottomNav />
    </div>
  );
}
