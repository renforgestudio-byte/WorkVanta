import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "Field Jobs" };

export default function FieldJobsPage() {
  return (
    <ModuleDataPage
      title="Field Jobs"
      subtitle="Scheduled, dispatched, and completed field jobs from the field_jobs table."
      table="field_jobs"
      titleField="title"
      fields={[
        { key: "status", label: "Status", type: "status" },
        { key: "scheduled_at", label: "Scheduled", type: "datetime" },
        { key: "location", label: "Location" },
        { key: "notes", label: "Notes" },
      ]}
      orderBy="scheduled_at"
      emptyTitle="No field jobs yet"
      emptyDescription="Dispatch work orders into field jobs and they will appear here."
      backHref="/app/field-service/work-orders"
    />
  );
}
