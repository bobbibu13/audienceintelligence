import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="text-4xl mb-3">🐙</div>
          <h1 className="text-xl font-bold text-zinc-100">Lonely Octopus</h1>
          <p className="text-sm text-zinc-500 mt-1">Audience Intelligence Dashboard</p>
        </div>

        {/* Card */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
          <h2 className="text-sm font-semibold text-zinc-300 mb-5">Sign in to continue</h2>
          <LoginForm />
        </div>

        <p className="text-center text-xs text-zinc-700 mt-6">
          Internal use only · Lonely Octopus team
        </p>
      </div>
    </div>
  );
}
