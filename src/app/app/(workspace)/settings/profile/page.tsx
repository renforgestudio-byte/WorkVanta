import { PageHeader } from "@/components/ui/page-header";
import { SettingsSubnav } from "@/components/settings/settings-subnav";
import { Field } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { createServerClient } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { updateProfile } from "@/app/actions/settings";

export const metadata = { title: "Profile settings" };

export default async function ProfileSettingsPage() {
  const ctx = await requireWorkspaceContext();
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("profiles")
    .select("full_name,email,phone,timezone")
    .eq("id", ctx.user.id)
    .maybeSingle();
  const profile = (data ?? {}) as {
    full_name?: string | null;
    email?: string | null;
    phone?: string | null;
    timezone?: string | null;
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Your personal profile information." />
      <SettingsSubnav />
      <div className="card max-w-2xl p-6">
        <form
          action={async (fd) => {
            "use server";
            await updateProfile(fd);
          }}
          className="space-y-4"
        >
          <Field name="full_name" label="Full name" defaultValue={profile.full_name ?? ""} />
          <Field
            label="Email"
            defaultValue={profile.email ?? ctx.user.email}
            disabled
            hint="Email changes are managed through account security."
          />
          <Field name="phone" label="Phone" defaultValue={profile.phone ?? ""} />
          <Field
            name="timezone"
            label="Timezone"
            defaultValue={profile.timezone ?? ""}
            hint="e.g. America/New_York"
          />
          <div className="flex justify-end border-t border-brand-border pt-4">
            <SubmitButton pendingLabel="Saving…">Save profile</SubmitButton>
          </div>
        </form>
      </div>
    </div>
  );
}
