import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "Purchase Orders" };

export default function PurchaseOrdersPage() {
  return (
    <ModuleDataPage
      title="Purchase Orders"
      subtitle="Material and vendor purchase orders scoped to this workspace."
      table="purchase_orders"
      titleField="number"
      fields={[
        { key: "status", label: "Status", type: "status" },
        { key: "total", label: "Total", type: "currency" },
        { key: "expected_date", label: "Expected", type: "date" },
        { key: "notes", label: "Notes" },
      ]}
      orderBy="expected_date"
      emptyTitle="No purchase orders yet"
      emptyDescription="Approved vendor and material purchase orders will appear here."
      backHref="/app/field-service/projects"
    />
  );
}
