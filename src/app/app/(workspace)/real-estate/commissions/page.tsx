import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function CommissionsPage() {
  return (
    <ModuleRouteState
      title="Commissions"
      description="Commission tracking needs transaction split workflows before it can show production data."
      backHref="/app/real-estate/properties"
      backLabel="Back to properties"
    />
  );
}
