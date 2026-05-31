import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "CSAT" };

export default function CsatPage() {
  return (
    <ModuleDataPage
      title="CSAT"
      subtitle="Customer satisfaction feedback records with real workspace scores."
      table="customer_feedback"
      titleField="message"
      fields={[
        { key: "feedback_type", label: "Type", type: "badge" },
        { key: "score", label: "Score" },
        { key: "status", label: "Status", type: "status" },
        { key: "created_at", label: "Created", type: "datetime" },
      ]}
      emptyTitle="No CSAT feedback yet"
      emptyDescription="Customer feedback with scores will appear here once submitted."
      backHref="/app/local-business/feedback"
    />
  );
}
