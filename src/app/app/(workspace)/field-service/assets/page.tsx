import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function FieldAssetsPage() {
  return (
    <ModuleRouteState
      title="Field assets"
      description="Asset tracking needs equipment records and assignment workflows before production data can appear."
      backHref="/app/field-service/inventory"
      backLabel="Back to inventory"
    />
  );
}
