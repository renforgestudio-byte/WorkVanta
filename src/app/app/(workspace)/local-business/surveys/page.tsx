import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function SurveysPage() {
  return (
    <ModuleRouteState
      title="Surveys"
      description="Survey workflows need form routing and response aggregation before production data can appear."
      backHref="/app/local-business/feedback"
      backLabel="Back to feedback"
    />
  );
}
