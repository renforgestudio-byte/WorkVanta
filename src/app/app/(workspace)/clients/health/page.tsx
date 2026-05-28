import { PageHeader } from "@/components/ui/page-header";
import { ClientsTabs } from "@/components/clients/clients-tabs";
import {
  ClientsView,
  type ClientRow,
} from "@/components/clients/clients-view";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listClients } from "@/lib/services";

export default async function ClientHealthPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listClients(ctx.workspace.id, "health")) as ClientRow[];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Client Health"
        subtitle="Clients flagged as at-risk or critical — prioritize outreach."
      />
      <ClientsTabs />
      <ClientsView rows={rows} filter="health" />
    </div>
  );
}
