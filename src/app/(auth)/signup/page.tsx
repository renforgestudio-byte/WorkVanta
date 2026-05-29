import Link from "next/link";
import { isSupabaseConfigured } from "@/lib/env";
import { SignupForm } from "./signup-form";

export const dynamic = "force-dynamic";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const sp = await searchParams;
  const configured = isSupabaseConfigured();

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold text-brand-deep">
          Create your workspace
        </h1>
        <p className="text-sm text-brand-muted">
          Spin up a free WorkVanta workspace in seconds.
        </p>
      </div>

      {!configured ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Supabase not configured.</strong> Sign-up will not persist
          until Supabase env vars are set.
        </div>
      ) : null}

      {sp.error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {sp.error}
        </div>
      ) : null}

      <SignupForm disabled={!configured} next={sp.next} />

      <p className="text-center text-sm text-brand-muted">
        Already have an account?{" "}
        <Link className="font-medium text-brand-blue" href="/login">
          Sign in
        </Link>
      </p>
    </div>
  );
}
