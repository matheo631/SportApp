import { Logo } from "@/components/branding/Logo";

// Root-level loading state — Next.js shows this as the Suspense fallback for
// the very first navigation (e.g. the "/" redirect while checking auth),
// before any nested route's own loading.tsx takes over. This is the app's
// startup splash moment.
export default function RootLoading() {
  return (
    <div className="flex min-h-dvh flex-1 items-center justify-center bg-background">
      <Logo textClassName="text-4xl" />
    </div>
  );
}
