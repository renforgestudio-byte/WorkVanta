import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "Pharmacy" };

export default function PharmacyPage() {
  return (
    <ModuleDataPage
      title="Pharmacy"
      subtitle="Medication and prescription records from the healthcare schema."
      table="prescriptions"
      titleField="medication"
      fields={[
        { key: "status", label: "Status", type: "status" },
        { key: "dosage", label: "Dosage" },
        { key: "frequency", label: "Frequency" },
        { key: "quantity", label: "Quantity" },
        { key: "prescribed_at", label: "Prescribed", type: "datetime" },
      ]}
      orderBy="prescribed_at"
      emptyTitle="No prescriptions yet"
      emptyDescription="Medication orders and prescription records will appear here."
      backHref="/app/healthcare/patients"
    />
  );
}
