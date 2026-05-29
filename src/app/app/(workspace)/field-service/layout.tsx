import type { ReactNode } from "react";
import { SetupRequiredState } from "@/components/ui/empty-state";
import { isModuleEnabled } from "@/lib/feature-flags";
import { FieldServiceSubnav } from "@/components/field-service/field-service-subnav";

export default async function FieldServiceLayout({ children }: { children: ReactNode }) {
  const enabled = await isModuleEnabled("field_service_module");
  if (!enabled) {
    return (
      <div className="space-y-6">
        <SetupRequiredState
          title="Field Service module is disabled"
          description="The Contractors / Field Service module is turned off for this platform. A Super Admin can enable it in /admin/feature-flags."
        />
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <FieldServiceSubnav />
      {children}
    </div>
  );
}
