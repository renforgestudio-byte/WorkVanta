import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function ContractsPage() {
  return (
    <ModuleRouteState
      title="Contracts"
      description="Contract workflows need signature and document storage providers before production data can appear."
      backHref="/app/field-service/projects"
      backLabel="Back to projects"
    />
  );
}
