import Link from "next/link";
import { Settings2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { SetupRequiredState } from "@/components/ui/empty-state";
import { AiChatPanel } from "@/components/ai/ai-chat-panel";
import { AiUsageMeter } from "@/components/ai/ai-usage-meter";
import { isAIProviderConfigured, isAiByokConfigured } from "@/lib/env";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { createServerClient } from "@/lib/supabase/server";
import { hasPermission } from "@/lib/auth/permissions";
import { PermissionDeniedState } from "@/components/ui/error-state";

export const metadata = { title: "AI Assistant" };

interface UsageRow {
  monthly_action_limit: number | null;
  current_actions: number;
  current_tokens: number;
  current_cost_cents: number;
}

export default async function AiAssistantPage() {
  const ctx = await requireWorkspaceContext();
  const platformReady = isAIProviderConfigured();
  const byokReady = isAiByokConfigured();

  // BYOK-configured workspaces may have a connected provider even if the
  // platform key is absent; check for any enabled+connected workspace provider.
  const supabase = await createServerClient();
  const { data: providers } = await supabase
    .from("workspace_ai_provider_settings")
    .select("status,enabled")
    .eq("workspace_id", ctx.workspace.id)
    .eq("enabled", true)
    .eq("status", "connected");
  const hasWorkspaceProvider = (providers ?? []).length > 0;
  const ready = platformReady || (byokReady && hasWorkspaceProvider);

  const { data: usage } = await supabase
    .from("ai_usage_limits")
    .select("monthly_action_limit,current_actions,current_tokens,current_cost_cents")
    .eq("workspace_id", ctx.workspace.id)
    .eq("scope", "workspace")
    .maybeSingle();
  const u = usage as UsageRow | null;

  const canUse = hasPermission(ctx.role, "records.create");

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Assistant"
        subtitle="Your workspace copilot — summaries, drafts, and search."
        actions={
          <Link href="/app/settings/ai-provider" className="btn-secondary h-9 px-3 text-sm">
            <Settings2 className="h-3.5 w-3.5" />
            AI settings
          </Link>
        }
      />

      {!ready ? (
        <SetupRequiredState
          title="Connect an AI provider to start"
          description="AI features require either a platform AI key or your own connected provider key (BYOK). No AI runs until a provider is connected — we never fake AI output."
          action={
            <Link href="/app/settings/ai-provider" className="btn-primary h-9 px-3 text-sm">
              Set up AI provider
            </Link>
          }
        />
      ) : !canUse ? (
        <PermissionDeniedState description="Your role can view the workspace but not use the AI assistant. Ask an admin to update your permissions." />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
          <AiChatPanel />
          <div className="space-y-4">
            <AiUsageMeter
              used={u?.current_actions ?? 0}
              limit={u?.monthly_action_limit ?? null}
              tokens={u?.current_tokens ?? undefined}
              costCents={u?.current_cost_cents ?? undefined}
            />
            <div className="card p-4 text-xs text-brand-muted">
              Every message is metered against your workspace AI limit and routed
              through your connected provider. Keys are decrypted server-side and
              never exposed to the browser.{" "}
              <Link href="/app/settings/ai/usage" className="text-brand-blue underline">
                View detailed usage
              </Link>
              .
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
