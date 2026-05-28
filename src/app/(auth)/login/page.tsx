import Link from "next/link";
import { isSupabaseConfigured } from "@/lib/env";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  return <LoginPageInner searchParams={searchParams} />;
}

async function LoginPageInner({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const configured = isSupabaseConfigured();

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold text-brand-deep">
          Welcome back
        </h1>
        <p className="text-sm text-brand-muted">
          Sign in to your WorkVanta workspace.
        </p>
      </div>

      {!configured ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Supabase not configured.</strong> Add Supabase env vars to
          enable sign-in.
        </div>
      ) : null}

      {sp.error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {sp.error}
        </div>
      ) : null}

      <LoginForm disabled={!configured} next={sp.next} />

      <p className="text-center text-sm text-brand-muted">
        New here?{" "}
        <Link className="font-medium text-brand-blue" href="/signup">
          Create an account
        </Link>
      </p>
    </div>
  );
}
