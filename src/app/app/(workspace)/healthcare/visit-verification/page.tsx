import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "Visit Verification" };

export default function VisitVerificationPage() {
  return (
    <ModuleDataPage
      title="Visit Verification"
      subtitle="Completed and in-progress visit records ready for verification."
      table="appointments"
      titleField="appointment_type"
      fields={[
        { key: "status", label: "Status", type: "status" },
        { key: "scheduled_at", label: "Scheduled", type: "datetime" },
        { key: "location", label: "Location" },
        { key: "duration_minutes", label: "Duration" },
      ]}
      orderBy="scheduled_at"
      emptyTitle="No visits ready for verification"
      emptyDescription="Appointment records will appear here when visits are scheduled or completed."
      backHref="/app/healthcare/appointments"
    />
  );
}
