import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "NPS" };

export default function NpsPage() {
  return (
    <ModuleDataPage
      title="NPS"
      subtitle="Net promoter feedback filtered from real customer feedback rows."
      table="customer_feedback"
      titleField="message"
      fields={[
        { key: "score", label: "Score" },
        { key: "status", label: "Status", type: "status" },
        { key: "created_at", label: "Created", type: "datetime" },
      ]}
      filters={[{ column: "feedback_type", value: "nps" }]}
      emptyTitle="No NPS responses yet"
      emptyDescription="NPS feedback rows will appear here after customers submit them."
      backHref="/app/local-business/feedback"
    />
  );
}
