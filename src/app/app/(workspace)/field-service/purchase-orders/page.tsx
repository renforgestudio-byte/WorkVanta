import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function PurchaseOrdersPage() {
  return (
    <ModuleRouteState
      title="Purchase orders"
      description="Purchase orders need procurement and vendor approval workflows before production data can appear."
      backHref="/app/field-service/vendors"
      backLabel="Back to vendors"
    />
  );
}
