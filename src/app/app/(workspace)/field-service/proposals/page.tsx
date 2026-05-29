import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function ProposalsPage() {
  return (
    <ModuleRouteState
      title="Proposals"
      description="Proposal workflows need templates, approval routing, and customer delivery before production data can appear."
      backHref="/app/field-service/projects"
      backLabel="Back to projects"
    />
  );
}
