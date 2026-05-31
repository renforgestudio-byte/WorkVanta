import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "Assets" };

export default function AssetsPage() {
  return (
    <ModuleDataPage
      title="Assets"
      subtitle="Reusable asset view backed by inventory items and field locations."
      table="inventory_items"
      titleField="name"
      fields={[
        { key: "sku", label: "SKU" },
        { key: "category", label: "Category", type: "badge" },
        { key: "quantity", label: "Quantity" },
        { key: "unit_cost", label: "Unit cost", type: "currency" },
        { key: "location", label: "Location" },
      ]}
      emptyTitle="No assets yet"
      emptyDescription="Tracked tools, equipment, and inventory-backed assets will appear here."
      backHref="/app/field-service/inventory"
    />
  );
}
