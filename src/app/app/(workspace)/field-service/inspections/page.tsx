import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "Inspections" };

export default function InspectionsPage() {
  return (
    <ModuleDataPage
      title="Inspections"
      subtitle="Inspection schedules, pass/fail status, and field notes from Supabase."
      table="inspections"
      titleField="inspection_type"
      fields={[
        { key: "status", label: "Status", type: "status" },
        { key: "inspector", label: "Inspector" },
        { key: "scheduled_at", label: "Scheduled", type: "datetime" },
        { key: "result_notes", label: "Result notes" },
      ]}
      orderBy="scheduled_at"
      emptyTitle="No inspections yet"
      emptyDescription="Create inspections from a project or job workflow and they will appear here."
      backHref="/app/field-service/projects"
    />
  );
}
