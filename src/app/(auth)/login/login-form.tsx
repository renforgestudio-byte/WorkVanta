"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Mail } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";

export function LoginForm({
  disabled,
  next,
}: {
  disabled?: boolean;
  next?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [magicSent, setMagicSent] = useState(false);
  const [pending, startTransition] = useTransition();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (disabled) return;
    setError(null);
    startTransition(async () => {
      try {
        const supabase = getBrowserClient();
        const { error: err } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (err) {
          setError(err.message);
          return;
        }
        router.push(next ?? "/app");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Sign in failed");
      }
    });
  }

  async function onMagicLink() {
    if (disabled || !email) return;
    setError(null);
    startTransition(async () => {
      try {
        const supabase = getBrowserClient();
        const { error: err } = await supabase.auth.signInWithOtp({
          email,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
              next ?? "/app"
            )}`,
          },
        });
        if (err) {
          setError(err.message);
          return;
        }
        setMagicSent(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not send magic link");
      }
    });
  }

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-brand-ink" htmlFor="email">
          Email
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
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-brand-ink" htmlFor="password">
            Password
          </label>
          <a
            href="/forgot-password"
            className="text-xs font-medium text-brand-blue hover:underline"
          >
            Forgot password?
          </a>
        </div>
        <input
          id="password"
          type="password"
          required
          autoComplete="current-password"
          className="input"
          placeholder="••••••••"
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

      {magicSent ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Check your email for the sign-in link.
        </div>
      ) : null}

      <button
        type="submit"
        disabled={pending || disabled}
        className="btn-primary w-full"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Sign in
      </button>

      <button
        type="button"
        disabled={pending || disabled || !email}
        onClick={onMagicLink}
        className="btn-secondary w-full"
      >
        <Mail className="h-4 w-4" />
        Email me a magic link
      </button>
    </form>
  );
}
