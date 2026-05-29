"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Mail, MailWarning } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";
import { sanitizeNextPath } from "@/lib/auth/redirect-safe";
import { resolvePostLoginRedirect } from "../actions";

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
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [resent, setResent] = useState(false);
  const [magicSent, setMagicSent] = useState(false);
  const [pending, startTransition] = useTransition();

  // Where Supabase should send confirmation/magic-link callbacks. The callback
  // route runs the post-auth resolver; we only pass a `next` if it's a safe
  // internal path (e.g. an invite link).
  function callbackUrl() {
    const safe = sanitizeNextPath(next);
    const base = `${window.location.origin}/auth/callback`;
    return safe ? `${base}?next=${encodeURIComponent(safe)}` : base;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (disabled) return;
    setError(null);
    setUnconfirmed(false);
    startTransition(async () => {
      try {
        const supabase = getBrowserClient();
        const { error: err } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (err) {
          const code = (err as { code?: string }).code;
          if (code === "email_not_confirmed" || /email not confirmed/i.test(err.message)) {
            setUnconfirmed(true);
            return;
          }
          setError(err.message);
          return;
        }
        // Session cookie is now set; ask the server where to go. Guard the
        // result so a transient server hiccup can't crash the form.
        const result = await resolvePostLoginRedirect(next);
        router.push(result?.destination ?? "/app");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Sign in failed");
      }
    });
  }

  async function onResendConfirmation() {
    if (!email) return;
    setError(null);
    startTransition(async () => {
      try {
        const supabase = getBrowserClient();
        const { error: err } = await supabase.auth.resend({
          type: "signup",
          email,
          options: { emailRedirectTo: callbackUrl() },
        });
        if (err) {
          setError(err.message);
          return;
        }
        setResent(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not resend");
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
          options: { emailRedirectTo: callbackUrl() },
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

  if (unconfirmed) {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <MailWarning className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <div className="font-semibold">Confirm your email first</div>
            <p className="mt-1">
              Your account exists but the email{" "}
              <strong>{email}</strong> hasn&apos;t been verified yet. Check your
              inbox for the confirmation link, or resend it below.
            </p>
          </div>
        </div>
        {resent ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            Confirmation email resent. Check your inbox (and spam folder).
          </div>
        ) : null}
        {error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        ) : null}
        <button
          type="button"
          onClick={onResendConfirmation}
          disabled={pending || resent}
          className="btn-primary w-full"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Resend confirmation email
        </button>
        <button
          type="button"
          onClick={() => {
            setUnconfirmed(false);
            setResent(false);
          }}
          className="btn-secondary w-full"
        >
          Back to sign in
        </button>
      </div>
    );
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
