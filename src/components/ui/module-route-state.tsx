import Link from "next/link";
import { ArrowLeft, Construction } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { SetupRequiredState } from "@/components/ui/empty-state";

export function ModuleRouteState({
  title,
  description,
  backHref = "/app/dashboard",
  backLabel = "Back to dashboard",
}: {
  title: string;
  description: string;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        subtitle={description}
        actions={
          <Link href={backHref} className="btn-secondary h-9 px-3 text-sm">
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Link>
        }
      />
      <SetupRequiredState
        title="Backend workflow not connected yet"
        description="This route is reserved in the WorkVanta navigation, but it needs its database/service workflow before it can show production data."
        action={
          <span className="inline-flex items-center gap-2 text-sm font-medium text-amber-900">
            <Construction className="h-4 w-4" />
            No fake data or fake provider state is shown here.
          </span>
        }
      />
    </div>
  );
}
