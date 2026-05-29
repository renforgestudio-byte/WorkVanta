import type { ReactNode } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { SetupRequiredState } from "@/components/ui/empty-state";
import { isModuleEnabled } from "@/lib/feature-flags";
import { HealthcareSubnav } from "@/components/healthcare/healthcare-subnav";

/**
 * Healthcare module gate. The module renders only when the platform
 * `healthcare_module` feature flag is on. A persistent compliance banner
 * reminds operators that a BAA is required before real PHI is stored in
 * production. Every PHI-bearing page additionally logs access (phi_access_logs).
 */
export default async function HealthcareLayout({ children }: { children: ReactNode }) {
  const enabled = await isModuleEnabled("healthcare_module");

  if (!enabled) {
    return (
      <div className="space-y-6">
        <SetupRequiredState
          title="Healthcare module is disabled"
          description="The Clinic / Healthcare module is turned off for this platform. A Super Admin can enable it in /admin/feature-flags. A signed BAA is required before storing real patient data."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-900">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <span className="font-semibold">PHI environment.</span> Access to
          patient data is logged. Do not store real PHI until a Business
          Associate Agreement is in place.{" "}
          <Link href="/admin/feature-flags" className="underline">
            Module settings
          </Link>
        </div>
      </div>
      <HealthcareSubnav />
      {children}
    </div>
  );
}
