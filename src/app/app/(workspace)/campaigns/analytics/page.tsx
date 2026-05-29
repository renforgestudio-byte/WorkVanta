import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function CampaignAnalyticsPage() {
  return (
    <ModuleRouteState
      title="Campaign analytics"
      description="Campaign analytics needs provider delivery metrics before it can show production reporting."
      backHref="/app/campaigns"
      backLabel="Back to campaigns"
    />
  );
}
