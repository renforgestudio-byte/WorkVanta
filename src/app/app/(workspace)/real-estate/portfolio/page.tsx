import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function PortfolioPage() {
  return (
    <ModuleRouteState
      title="Portfolio"
      description="Portfolio reporting needs property valuation and ownership rollups before it can show production data."
      backHref="/app/real-estate/properties"
      backLabel="Back to properties"
    />
  );
}
