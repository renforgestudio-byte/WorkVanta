import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { ClientsTabs } from "@/components/clients/clients-tabs";
import {
  ClientsView,
  type ClientRow,
} from "@/components/clients/clients-view";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listClients } from "@/lib/services";
import { ClientDrawer } from "@/components/create/client-drawer";

export default async function AllClientsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listClients(ctx.workspace.id, "all")) as ClientRow[];

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Clients"
        subtitle="Every client tracked in this workspace."
        actions={
          <Link
            href="/app/clients/all?create=client"
            className="btn-primary h-9 px-4 text-sm"
          >
            New Client
          </Link>
        }
      />
      <ClientsTabs />
      <ClientsView rows={rows} filter="all" />
      <ClientDrawer />
    </div>
  );
}
