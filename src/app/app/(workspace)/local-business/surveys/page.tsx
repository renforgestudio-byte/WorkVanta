import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "Surveys" };

export default function SurveysPage() {
  return (
    <ModuleDataPage
      title="Surveys"
      subtitle="Customer survey definitions and response counts from Supabase."
      table="surveys"
      titleField="title"
      fields={[
        { key: "status", label: "Status", type: "status" },
        { key: "response_count", label: "Responses" },
        { key: "description", label: "Description" },
        { key: "created_at", label: "Created", type: "datetime" },
      ]}
      emptyTitle="No surveys yet"
      emptyDescription="Create surveys to collect CSAT, NPS, and service feedback."
      backHref="/app/local-business/feedback"
    />
  );
}
