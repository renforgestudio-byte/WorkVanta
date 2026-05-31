import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "Clinical Billing" };

export default function ClinicalBillingPage() {
  return (
    <ModuleDataPage
      title="Clinical Billing"
      subtitle="Claims and payer status records connected to Supabase."
      table="claims"
      titleField="claim_number"
      fields={[
        { key: "claim_type", label: "Type", type: "badge" },
        { key: "status", label: "Status", type: "status" },
        { key: "payer", label: "Payer" },
        { key: "amount", label: "Amount", type: "currency" },
        { key: "submitted_date", label: "Submitted", type: "date" },
      ]}
      orderBy="submitted_date"
      emptyTitle="No claims yet"
      emptyDescription="Clinical claims will appear here after billing submissions are created."
      backHref="/app/healthcare/patients"
    />
  );
}
