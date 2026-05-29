import Link from "next/link";
import { MailCheck } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/env";
import { ResendVerificationForm } from "./resend-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Verify your email" };

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; next?: string }>;
}) {
  const sp = await searchParams;
  const configured = isSupabaseConfigured();
  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-brand-blue">
          <MailCheck className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-semibold text-brand-deep">
          Verify your email
        </h1>
        <p className="text-sm text-brand-muted">
          We sent a verification link
          {sp.email ? (
            <>
              {" "}
              to <strong>{sp.email}</strong>
            </>
          ) : null}
          . Click it to activate your workspace. The link expires in 24 hours.
        </p>
      </div>

      {configured ? (
        <ResendVerificationForm defaultEmail={sp.email ?? ""} next={sp.next} />
      ) : (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Supabase not configured.</strong>
        </div>
      )}

      <p className="text-center text-sm text-brand-muted">
        Already verified?{" "}
        <Link className="font-medium text-brand-blue" href="/login">
          Sign in
        </Link>
      </p>
    </div>
  );
}
