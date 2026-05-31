import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "Campaign Analytics" };

export default function CampaignAnalyticsPage() {
  return (
    <ModuleDataPage
      title="Campaign Analytics"
      subtitle="Campaign rows and launch status backed by the campaigns table."
      table="campaigns"
      titleField="name"
      fields={[
        { key: "channel", label: "Channel", type: "badge" },
        { key: "status", label: "Status", type: "status" },
        { key: "scheduled_at", label: "Scheduled", type: "datetime" },
        { key: "launched_at", label: "Launched", type: "datetime" },
      ]}
      emptyTitle="No campaign analytics yet"
      emptyDescription="Campaign delivery data will appear after real campaigns are created or launched."
      backHref="/app/campaigns"
    />
  );
}
