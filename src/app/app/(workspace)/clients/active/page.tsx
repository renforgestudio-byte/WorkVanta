import { PageHeader } from "@/components/ui/page-header";
import { ClientsTabs } from "@/components/clients/clients-tabs";
import {
  ClientsView,
  type ClientRow,
} from "@/components/clients/clients-view";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listClients } from "@/lib/services";

export default async function ActiveClientsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listClients(ctx.workspace.id, "active")) as ClientRow[];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Active Clients"
        subtitle="Currently active accounts — track deliverables and engagement."
      />
      <ClientsTabs />
      <ClientsView rows={rows} filter="active" />
    </div>
  );
}
