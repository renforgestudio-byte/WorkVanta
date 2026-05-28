import Link from "next/link";
import { isSupabaseConfigured } from "@/lib/env";
import { ResetPasswordForm } from "./reset-password-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Set a new password" };

export default function ResetPasswordPage() {
  const configured = isSupabaseConfigured();
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold text-brand-deep">
          Set a new password
        </h1>
        <p className="text-sm text-brand-muted">
          Choose a strong password you don&apos;t use anywhere else.
        </p>
      </div>

      {!configured ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Supabase not configured.</strong>
        </div>
      ) : (
        <ResetPasswordForm />
      )}

      <p className="text-center text-sm text-brand-muted">
        <Link className="font-medium text-brand-blue" href="/login">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
