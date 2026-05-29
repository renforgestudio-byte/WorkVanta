import type { ReactNode } from "react";
import { SetupRequiredState } from "@/components/ui/empty-state";
import { isModuleEnabled } from "@/lib/feature-flags";
import { LocalBusinessSubnav } from "@/components/local-business/local-business-subnav";

export default async function LocalBusinessLayout({ children }: { children: ReactNode }) {
  const enabled = await isModuleEnabled("local_business_module");
  if (!enabled) {
    return (
      <div className="space-y-6">
        <SetupRequiredState
          title="Local Business module is disabled"
          description="The Local Business module is turned off for this platform. A Super Admin can enable it in /admin/feature-flags."
        />
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <LocalBusinessSubnav />
      {children}
    </div>
  );
}
