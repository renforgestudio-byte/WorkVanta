"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";

export function SignupForm({ disabled }: { disabled?: boolean }) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [pending, startTransition] = useTransition();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (disabled) return;
    setError(null);
    startTransition(async () => {
      try {
        const supabase = getBrowserClient();
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/app/onboarding`,
          },
        });
        if (err) {
          setError(err.message);
          return;
        }
        if (!data.session) {
          setNeedsConfirmation(true);
          return;
        }
        router.push("/app/onboarding");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Sign up failed");
      }
    });
  }

  if (needsConfirmation) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
        We sent a confirmation link to <strong>{email}</strong>. Click it to
        activate your workspace.
      </div>
    );
  }

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-brand-ink" htmlFor="full_name">
          Full name
        </label>
        <input
          id="full_name"
          required
          autoComplete="name"
          className="input"
          placeholder="Jane Smith"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          disabled={disabled}
        />
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-brand-ink" htmlFor="email">
          Work email
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          className="input"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={disabled}
        />
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-brand-ink" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="input"
          placeholder="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={disabled}
        />
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={pending || disabled}
        className="btn-primary w-full"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Create workspace
      </button>
      <p className="text-center text-xs text-brand-muted">
        By signing up you agree to our{" "}
        <a className="underline" href="/terms">
          Terms
        </a>{" "}
        and{" "}
        <a className="underline" href="/privacy">
          Privacy Policy
        </a>
        .
      </p>
    </form>
  );
}
