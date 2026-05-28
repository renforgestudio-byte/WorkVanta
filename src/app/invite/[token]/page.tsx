import Link from "next/link";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { AcceptForm } from "./accept-form";

export const dynamic = "force-dynamic";

export default async function AcceptInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  if (!supabaseConfigured()) {
    return (
      <Shell>
        <h1 className="text-2xl font-semibold text-brand-deep">
          Supabase not configured
        </h1>
        <p className="mt-2 text-sm text-brand-muted">
          The invite cannot be accepted until Supabase env vars are added.
        </p>
        <Link href="/" className="btn-secondary mt-5 inline-flex">
          Back to home
        </Link>
      </Shell>
    );
  }

  const supabase = await createServerClient();
  const { data: invite } = await supabase
    .from("workspace_invitations")
    .select(
      "id,email,role,expires_at,accepted_at,workspace:workspaces(name,industry)"
    )
    .eq("token", token)
    .maybeSingle();

  if (!invite) {
    return (
      <Shell>
        <h1 className="text-2xl font-semibold text-brand-deep">
          Invitation not found
        </h1>
        <p className="mt-2 text-sm text-brand-muted">
          This link is invalid or has already been used.
        </p>
        <Link href="/" className="btn-secondary mt-5 inline-flex">
          Back to home
        </Link>
      </Shell>
    );
  }

  if (invite.accepted_at) {
    return (
      <Shell>
        <h1 className="text-2xl font-semibold text-brand-deep">
          Invitation already accepted
        </h1>
        <Link href="/app" className="btn-primary mt-5 inline-flex">
          Go to your workspace
        </Link>
      </Shell>
    );
  }

  if (new Date(invite.expires_at as string) < new Date()) {
    return (
      <Shell>
        <h1 className="text-2xl font-semibold text-brand-deep">
          Invitation expired
        </h1>
        <p className="mt-2 text-sm text-brand-muted">
          Ask your workspace admin to send a fresh invite.
        </p>
      </Shell>
    );
  }

  const workspace = Array.isArray(invite.workspace)
    ? invite.workspace[0]
    : invite.workspace;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <Shell>
      <h1 className="text-2xl font-semibold text-brand-deep">
        You&apos;re invited to {workspace?.name ?? "this workspace"}
      </h1>
      <p className="mt-2 text-sm text-brand-muted">
        Joining as <strong>{invite.role as string}</strong>. The invitation was
        sent to <strong>{invite.email as string}</strong>.
      </p>
      {!user ? (
        <div className="mt-5 space-y-3">
          <p className="text-sm text-brand-ink">
            Create an account or sign in with{" "}
            <strong>{invite.email as string}</strong> to accept.
          </p>
          <div className="flex gap-2">
            <Link
              href={`/signup?next=${encodeURIComponent(`/invite/${token}`)}`}
              className="btn-primary"
            >
              Create account
            </Link>
            <Link
              href={`/login?next=${encodeURIComponent(`/invite/${token}`)}`}
              className="btn-secondary"
            >
              Sign in
            </Link>
          </div>
        </div>
      ) : (
        <AcceptForm
          token={token}
          inviteEmail={invite.email as string}
          signedInEmail={user.email ?? ""}
        />
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-background px-4">
      <div className="card w-full max-w-lg p-8">
        <img
          src="/assets/brand/workvanta-logo.png"
          alt="WorkVanta"
          className="mb-5 h-8"
        />
        {children}
      </div>
    </div>
  );
}
