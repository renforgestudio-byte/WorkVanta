import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function LogisticsPage() {
  return (
    <ModuleRouteState
      title="Logistics"
      description="Logistics needs route, crew, and asset movement workflows before production data can appear."
      backHref="/app/field-service/projects"
      backLabel="Back to projects"
    />
  );
}
