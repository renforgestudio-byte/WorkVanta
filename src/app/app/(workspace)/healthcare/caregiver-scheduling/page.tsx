import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "Caregiver Scheduling" };

export default function CaregiverSchedulingPage() {
  return (
    <ModuleDataPage
      title="Caregiver Scheduling"
      subtitle="Caregiver visit schedules backed by appointment records."
      table="appointments"
      titleField="appointment_type"
      fields={[
        { key: "status", label: "Status", type: "status" },
        { key: "scheduled_at", label: "Scheduled", type: "datetime" },
        { key: "duration_minutes", label: "Duration" },
        { key: "location", label: "Location" },
        { key: "reason", label: "Reason" },
      ]}
      orderBy="scheduled_at"
      emptyTitle="No caregiver visits scheduled"
      emptyDescription="Caregiver and home-care appointments will populate this view."
      backHref="/app/healthcare/appointments"
    />
  );
}
