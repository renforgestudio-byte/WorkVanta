import Link from "next/link";
import { ArrowLeft, Mail, MessageSquare, Megaphone, CheckCircle2 } from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { SetupRequiredState } from "@/components/ui/empty-state";
import { isResendConfigured, isTwilioConfigured } from "@/lib/env";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { CampaignDrawer } from "@/components/create/campaign-drawer";

const CHANNELS = [
  {
    id: "email",
    label: "Email",
    description: "Broadcast to your contact list via Resend.",
    icon: Mail,
    env: "RESEND_API_KEY",
    docHref: "/app/integrations",
  },
  {
    id: "sms",
    label: "SMS",
    description: "Text-message campaigns via Twilio.",
    icon: MessageSquare,
    env: "TWILIO_*",
    docHref: "/app/integrations",
  },
  {
    id: "in_app",
    label: "In-app broadcast",
    description: "Push a notification to all active workspace members.",
    icon: Megaphone,
    env: null,
    docHref: null,
  },
];

export default async function CampaignBuilderPage() {
  await requireWorkspaceContext();
  const emailReady = isResendConfigured();
  const smsReady = isTwilioConfigured();

  function isReady(id: string) {
    if (id === "email") return emailReady;
    if (id === "sms") return smsReady;
    return true;
  }

  return (
    <DashboardShell
      title="Campaign Builder"
      subtitle="Choose a channel and configure your campaign."
      actions={
        <Link href="/app/campaigns" className="btn-secondary h-9 px-3 text-sm">
          <ArrowLeft className="h-4 w-4" />
          All campaigns
        </Link>
      }
    >
      {!emailReady && !smsReady ? (
        <SetupRequiredState
          title="No campaign channels connected"
          description="Add RESEND_API_KEY for email or TWILIO_* variables for SMS to enable outbound campaigns."
          action={
            <Link href="/app/integrations" className="btn-primary h-9 px-3 text-sm">
              Connect a channel
            </Link>
          }
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        {CHANNELS.map(({ id, label, description, icon: Icon, docHref }) => {
          const ready = isReady(id);
          return (
            <div
              key={id}
              className="card flex flex-col gap-4 p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    ready
                      ? "bg-blue-50 text-brand-blue"
                      : "bg-slate-100 text-brand-muted"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                {ready ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    Ready
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                    Setup needed
                  </span>
                )}
              </div>
              <div>
                <div className="font-semibold text-brand-deep">{label}</div>
                <p className="mt-1 text-sm text-brand-muted">{description}</p>
              </div>
              {ready ? (
                <Link
                  href={`/app/campaigns?create=campaign&channel=${id}`}
                  className="btn-primary mt-auto h-9 px-4 text-sm"
                >
                  Create {label} campaign
                </Link>
              ) : docHref ? (
                <Link href={docHref} className="btn-secondary mt-auto h-9 px-4 text-sm">
                  Connect channel
                </Link>
              ) : null}
            </div>
          );
        })}
      </div>

      <CampaignDrawer />
    </DashboardShell>
  );
}
