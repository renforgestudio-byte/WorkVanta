import Link from "next/link";
import { Bot, Settings2, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { SetupRequiredState } from "@/components/ui/empty-state";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { isAIProviderConfigured, isAiByokConfigured } from "@/lib/env";
import { requireWorkspaceContext } from "@/lib/workspace-context";

export const metadata = { title: "AI Assistant" };

const CAPABILITIES = [
  "Summarize a lead, deal, or client record",
  "Draft a follow-up email or SMS",
  "Generate an SOP from a description",
  "Search across your SOPs and documents",
  "Draft a campaign brief",
];

export default async function AiAssistantPage() {
  await requireWorkspaceContext();
  const platformReady = isAIProviderConfigured();
  const byokReady = isAiByokConfigured();
  const ready = platformReady || byokReady;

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
          description="AI features require either a platform AI key or your own provider key (BYOK). No AI runs until a provider is connected — we never fake AI output."
          action={
            <Link href="/app/settings/ai-provider" className="btn-primary h-9 px-3 text-sm">
              Set up AI provider
            </Link>
          }
        />
      ) : (
        <Card>
          <CardHeader title="Assistant" subtitle="Provider connected. Full chat lands with the AI usage engine in Phase 7." />
          <CardBody>
            <div className="flex items-start gap-3 rounded-xl border border-brand-border bg-slate-50 p-4">
              <Bot className="mt-0.5 h-5 w-5 text-brand-violet" />
              <p className="text-sm text-brand-muted">
                The provider is configured. The metered chat interface, usage
                tracking, and per-feature model selection are wired up in Phase 7
                (AI / BYOK / usage engine). This page confirms your provider is
                ready and shows what the assistant will do.
              </p>
            </div>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader title="What the assistant can do" />
        <CardBody>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {CAPABILITIES.map((c) => (
              <li key={c} className="flex items-center gap-2 rounded-lg border border-brand-border bg-white p-3 text-sm">
                <Sparkles className="h-4 w-4 shrink-0 text-brand-violet" />
                {c}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-brand-muted">
            Every AI action will be metered and billed per your plan + AI add-on.
            Manage limits and provider keys in{" "}
            <Link href="/app/settings/ai-provider" className="text-brand-blue underline">
              AI settings
            </Link>
            .
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
