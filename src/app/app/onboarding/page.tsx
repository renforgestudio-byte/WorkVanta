import { redirect } from "next/navigation";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { listUserWorkspaces } from "@/lib/workspace-context";
import { OnboardingForm } from "./onboarding-form";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  if (!supabaseConfigured()) {
    redirect("/setup-required");
  }
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const workspaces = await listUserWorkspaces(user.id);
  if (workspaces.length > 0) {
    redirect("/app");
  }

  return (
    <div className="min-h-screen bg-brand-background py-12">
      <div className="container max-w-2xl">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <img
            src="/assets/brand/workvanta-logo.png"
            alt="WorkVanta"
            className="h-8"
          />
          <h1 className="text-3xl font-semibold text-brand-deep">
            Set up your workspace
          </h1>
          <p className="max-w-md text-sm text-brand-muted">
            Tell us about your business so we can tailor your modules and
            templates.
          </p>
        </div>
        <div className="card p-6 md:p-8">
          <OnboardingForm
            defaultName={
              (user.user_metadata?.full_name as string | undefined) ?? ""
            }
            defaultEmail={user.email ?? ""}
          />
        </div>
      </div>
    </div>
  );
}
