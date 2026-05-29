import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import { ClientsTabs } from "@/components/clients/clients-tabs";
import {
  ClientsView,
  type ClientRow,
} from "@/components/clients/clients-view";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listClients } from "@/lib/services";
import { ClientDrawer } from "@/components/create/client-drawer";

export default async function ClientsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listClients(ctx.workspace.id, "all")) as ClientRow[];

  return (
    <DashboardShell
      title="Clients"
      subtitle="Active accounts, renewals, and health signals."
      actions={
        <Link href="/app/clients?create=client" className="btn-primary h-9 px-4 text-sm">
          New Client
        </Link>
      }
    >
      <ClientsTabs />
      <ClientsView rows={rows} filter="all" />
      <ClientDrawer />
    </DashboardShell>
  );
}
