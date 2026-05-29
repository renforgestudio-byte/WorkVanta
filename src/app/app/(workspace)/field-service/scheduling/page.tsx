import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function SchedulingPage() {
  return (
    <ModuleRouteState
      title="Field scheduling"
      description="Crew scheduling needs dispatch availability and assignment workflows before production data can appear."
      backHref="/app/field-service/work-orders"
      backLabel="Back to work orders"
    />
  );
}
