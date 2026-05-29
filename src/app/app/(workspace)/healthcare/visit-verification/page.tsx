import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function VisitVerificationPage() {
  return (
    <ModuleRouteState
      title="Visit verification"
      description="Electronic visit verification needs location, caregiver, and visit attestation workflows before production data can appear."
      backHref="/app/healthcare/appointments"
      backLabel="Back to appointments"
    />
  );
}
