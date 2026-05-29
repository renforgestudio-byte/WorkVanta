import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function CaregiverSchedulingPage() {
  return (
    <ModuleRouteState
      title="Caregiver scheduling"
      description="Caregiver scheduling needs availability, visit assignment, and compliance workflows before production data can appear."
      backHref="/app/healthcare/appointments"
      backLabel="Back to appointments"
    />
  );
}
