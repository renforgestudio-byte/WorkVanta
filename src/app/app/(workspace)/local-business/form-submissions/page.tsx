import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function FormSubmissionsPage() {
  return (
    <ModuleRouteState
      title="Form submissions"
      description="Submission inboxes need routed public forms and response workflows before production data can appear."
      backHref="/app/forms"
      backLabel="Back to forms"
    />
  );
}
