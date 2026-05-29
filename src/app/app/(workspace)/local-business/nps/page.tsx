import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function NpsPage() {
  return (
    <ModuleRouteState
      title="NPS"
      description="NPS dashboards need survey responses before production scoring can appear."
      backHref="/app/local-business/feedback"
      backLabel="Back to feedback"
    />
  );
}
