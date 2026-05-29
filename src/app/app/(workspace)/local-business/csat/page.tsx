import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function CsatPage() {
  return (
    <ModuleRouteState
      title="CSAT"
      description="CSAT dashboards need survey responses before production scoring can appear."
      backHref="/app/local-business/feedback"
      backLabel="Back to feedback"
    />
  );
}
