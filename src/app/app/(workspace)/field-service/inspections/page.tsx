import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function InspectionsPage() {
  return (
    <ModuleRouteState
      title="Inspections"
      description="Inspection checklists and findings need their database workflow before production data can appear."
      backHref="/app/field-service/projects"
      backLabel="Back to projects"
    />
  );
}
