import Link from "next/link";
import { Loader2, ShieldAlert, Compass, ArrowLeft } from "lucide-react";

/**
 * Shared, presentational auth/onboarding/dashboard transition states. No client
 * interactivity — safe to render from server components and Suspense fallbacks.
 */

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[60vh] w-full items-center justify-center px-4">
      <div className="w-full max-w-md text-center">{children}</div>
    </div>
  );
}

/** Shown while workspace/dashboard data is being resolved on the server. */
export function DashboardLoadingState({
  message = "Loading your workspace…",
}: {
  message?: string;
}) {
  return (
    <Centered>
      <div className="card flex flex-col items-center gap-4 p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-brand-blue to-brand-violet text-white">
          <Loader2 className="h-6 w-6 animate-spin" />
        </span>
        <div>
          <div className="text-base font-semibold text-brand-deep">
            {message}
          </div>
          <p className="mt-1 text-sm text-brand-muted">
            Validating your session and permissions.
          </p>
        </div>
      </div>
    </Centered>
  );
}

/** Shown momentarily while routing a user with no workspace into onboarding. */
export function RedirectingToOnboardingState() {
  return (
    <Centered>
      <div className="card flex flex-col items-center gap-4 p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-50 text-brand-violet">
          <Compass className="h-6 w-6" />
        </span>
        <div>
          <div className="text-base font-semibold text-brand-deep">
            Setting things up…
          </div>
          <p className="mt-1 text-sm text-brand-muted">
            Taking you to workspace setup.
          </p>
        </div>
      </div>
    </Centered>
  );
}

/**
 * Shown when an authenticated member lacks the permission for an action/route.
 * Distinct from "not signed in" — the user is valid, the role is insufficient.
 */
export function PermissionDeniedState({
  permission,
  backHref = "/app",
}: {
  permission?: string;
  backHref?: string;
}) {
  return (
    <Centered>
      <div className="card flex flex-col items-center gap-4 p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
          <ShieldAlert className="h-6 w-6" />
        </span>
        <div>
          <div className="text-lg font-semibold text-brand-deep">
            You don&apos;t have access to this
          </div>
          <p className="mt-1 text-sm text-brand-muted">
            Your role in this workspace doesn&apos;t include the
            {permission ? (
              <>
                {" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-brand-ink">
                  {permission}
                </code>{" "}
              </>
            ) : (
              " required "
            )}
            permission. Ask a workspace owner or admin if you need it.
          </p>
        </div>
        <Link href={backHref} className="btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>
      </div>
    </Centered>
  );
}
