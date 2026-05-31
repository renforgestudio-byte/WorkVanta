import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "Logistics" };

export default function LogisticsPage() {
  return (
    <ModuleDataPage
      title="Logistics"
      subtitle="Route and dispatch logistics backed by scheduled field jobs."
      table="field_jobs"
      titleField="title"
      fields={[
        { key: "status", label: "Status", type: "status" },
        { key: "scheduled_at", label: "Scheduled", type: "datetime" },
        { key: "location", label: "Location" },
        { key: "arrived_at", label: "Arrived", type: "datetime" },
        { key: "completed_at", label: "Completed", type: "datetime" },
      ]}
      orderBy="scheduled_at"
      emptyTitle="No logistics activity yet"
      emptyDescription="Scheduled field jobs with locations will populate this logistics view."
      backHref="/app/field-service/field-jobs"
    />
  );
}
