import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "Commissions" };

export default function CommissionsPage() {
  return (
    <ModuleDataPage
      title="Commissions"
      subtitle="Commission amounts from property transactions."
      table="property_transactions"
      titleField="transaction_type"
      fields={[
        { key: "status", label: "Status", type: "status" },
        { key: "amount", label: "Transaction amount", type: "currency" },
        { key: "commission_amount", label: "Commission", type: "currency" },
        { key: "expected_close_date", label: "Expected close", type: "date" },
      ]}
      orderBy="expected_close_date"
      emptyTitle="No commissions yet"
      emptyDescription="Closed and pending property transaction commissions will appear here."
      backHref="/app/real-estate/transactions"
    />
  );
}
