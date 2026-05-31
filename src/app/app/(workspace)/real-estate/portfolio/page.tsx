import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "Portfolio" };

export default function PortfolioPage() {
  return (
    <ModuleDataPage
      title="Portfolio"
      subtitle="Workspace property portfolio backed by the properties table."
      table="properties"
      titleField="name"
      fields={[
        { key: "property_type", label: "Type", type: "badge" },
        { key: "status", label: "Status", type: "status" },
        { key: "market_value", label: "Market value", type: "currency" },
        { key: "city", label: "City" },
        { key: "state", label: "State" },
      ]}
      emptyTitle="No portfolio properties yet"
      emptyDescription="Properties added to this workspace will appear in the portfolio view."
      backHref="/app/real-estate/properties"
    />
  );
}
