import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "Listings" };

export default function ListingsPage() {
  return (
    <ModuleDataPage
      title="Listings"
      subtitle="Listed properties from the real-estate schema."
      table="properties"
      titleField="name"
      fields={[
        { key: "property_type", label: "Type", type: "badge" },
        { key: "status", label: "Status", type: "status" },
        { key: "list_price", label: "List price", type: "currency" },
        { key: "city", label: "City" },
        { key: "state", label: "State" },
      ]}
      filters={[{ column: "status", value: "listed" }]}
      emptyTitle="No active listings"
      emptyDescription="Properties marked as listed will appear here automatically."
      backHref="/app/real-estate/properties"
    />
  );
}
