import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function PharmacyPage() {
  return (
    <ModuleRouteState
      title="Pharmacy"
      description="Pharmacy workflows need medication, prescribing, and dispensing integrations before production data can appear."
      backHref="/app/healthcare/patients"
      backLabel="Back to patients"
    />
  );
}
