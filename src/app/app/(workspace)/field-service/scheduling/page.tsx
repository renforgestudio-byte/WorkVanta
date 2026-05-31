import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "Scheduling" };

export default function SchedulingPage() {
  return (
    <ModuleDataPage
      title="Scheduling"
      subtitle="Scheduled field jobs and assignment windows from Supabase."
      table="field_jobs"
      titleField="title"
      fields={[
        { key: "status", label: "Status", type: "status" },
        { key: "scheduled_at", label: "Scheduled", type: "datetime" },
        { key: "location", label: "Location" },
        { key: "completed_at", label: "Completed", type: "datetime" },
      ]}
      orderBy="scheduled_at"
      emptyTitle="No scheduled field jobs"
      emptyDescription="Schedule jobs from work orders to populate the field-service calendar."
      backHref="/app/field-service/work-orders"
    />
  );
}
