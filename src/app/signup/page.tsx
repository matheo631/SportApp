import { AuthForm } from "@/components/auth/AuthForm";

export default function SignupPage() {
  return (
    <div className="flex min-h-dvh flex-1 flex-col items-center justify-center px-5 py-16">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-bold tracking-tight">
          Sport<span className="text-accent-green">App</span>
        </h1>
        <p className="mt-1 text-sm text-muted">
          Crée ton compte pour commencer.
        </p>
      </div>
      <div className="w-full max-w-sm">
        <AuthForm mode="signup" />
      </div>
    </div>
  );
}
