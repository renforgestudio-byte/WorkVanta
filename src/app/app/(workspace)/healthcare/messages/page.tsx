import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function HealthcareMessagesPage() {
  return (
    <ModuleRouteState
      title="Healthcare messages"
      description="Secure healthcare messaging needs PHI-safe delivery, access logging, and patient consent workflows before production data can appear."
      backHref="/app/healthcare/patients"
      backLabel="Back to patients"
    />
  );
}
