import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function ClinicalBillingPage() {
  return (
    <ModuleRouteState
      title="Clinical billing"
      description="Clinical billing needs claims, coding, and payer workflows before production data can appear."
      backHref="/app/healthcare/patients"
      backLabel="Back to patients"
    />
  );
}
