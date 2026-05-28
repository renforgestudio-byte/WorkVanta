import Link from "next/link";

export default function SetupRequiredPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-background px-4">
      <div className="card max-w-xl p-8 text-center">
        <img
          src="/assets/brand/workvanta-logo.png"
          alt="WorkVanta"
          className="mx-auto h-10 w-auto"
        />
        <h1 className="mt-6 text-2xl font-semibold text-brand-deep">
          Supabase setup required
        </h1>
        <p className="mt-3 text-sm text-brand-muted">
          WorkVanta needs a Supabase project to handle authentication, data,
          and storage. Add the following environment variables and restart the
          app to continue.
        </p>
        <div className="mt-5 rounded-xl bg-slate-900 px-4 py-3 text-left font-mono text-xs text-slate-100">
          <div>NEXT_PUBLIC_SUPABASE_URL=…</div>
          <div>NEXT_PUBLIC_SUPABASE_ANON_KEY=…</div>
          <div>SUPABASE_SERVICE_ROLE_KEY=…</div>
        </div>
        <p className="mt-4 text-xs text-brand-muted">
          Apply the migrations in <code>supabase/migrations/</code> to create
          the schema, RLS policies, and storage buckets.
        </p>
        <Link
          href="/"
          className="btn-secondary mt-6 inline-flex"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
