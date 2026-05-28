import Link from "next/link";
import { isSupabaseConfigured } from "@/lib/env";
import { ForgotPasswordForm } from "./forgot-password-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  const configured = isSupabaseConfigured();
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold text-brand-deep">
          Reset your password
        </h1>
        <p className="text-sm text-brand-muted">
          Enter your email and we&apos;ll send you a secure link to set a new
          password.
        </p>
      </div>

      {!configured ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Supabase not configured.</strong> Password reset requires
          Supabase auth env vars.
        </div>
      ) : null}

      <ForgotPasswordForm disabled={!configured} />

      <p className="text-center text-sm text-brand-muted">
        Remembered it?{" "}
        <Link className="font-medium text-brand-blue" href="/login">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
