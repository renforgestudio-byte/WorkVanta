"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { sanitizeNextPath } from "@/lib/auth/redirect-safe";

export function ResendVerificationForm({
  defaultEmail,
  next,
}: {
  defaultEmail: string;
  next?: string;
}) {
  const [email, setEmail] = useState(defaultEmail);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();

  function onResend(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setError(null);
    startTransition(async () => {
      try {
        const supabase = getBrowserClient();
        // The callback route runs the post-auth resolver; only pin a `next`
        // when it's a safe internal path (e.g. an invite link).
        const safeNext = sanitizeNextPath(next);
        const callback = `${window.location.origin}/auth/callback`;
        const { error: err } = await supabase.auth.resend({
          type: "signup",
          email,
          options: {
            emailRedirectTo: safeNext
              ? `${callback}?next=${encodeURIComponent(safeNext)}`
              : callback,
          },
        });
        if (err) {
          setError(err.message);
          return;
        }
        setSent(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not resend");
      }
    });
  }

  if (sent) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <div className="font-semibold">Verification email resent</div>
          <p className="mt-1">Check your inbox (and spam folder).</p>
        </div>
      </div>
    );
  }

  return (
    <form className="space-y-3" onSubmit={onResend}>
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-brand-ink" htmlFor="email">
          Resend to
        </label>
        <input
          id="email"
          type="email"
          required
          className="input"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      ) : null}
      <button
        type="submit"
        disabled={pending || !email}
        className="btn-secondary w-full"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Resend verification email
      </button>
    </form>
  );
}
