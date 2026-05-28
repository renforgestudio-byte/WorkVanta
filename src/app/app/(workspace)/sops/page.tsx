import Link from "next/link";
import { BookOpenCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listSops } from "@/lib/services";
import { SopDrawer } from "@/components/create/sop-drawer";

type Sop = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  status: string;
  version: number;
  created_at: string;
};

export default async function SopsPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listSops(ctx.workspace.id)) as Sop[];

  const columns: Column<Sop>[] = [
    {
      key: "title",
      header: "SOP",
      cell: (s) => (
        <Link
          href={`/app/sops/${s.id}`}
          className="block hover:text-brand-blue"
        >
          <div className="font-medium text-brand-deep">{s.title}</div>
          {s.description ? (
            <div className="text-xs text-brand-muted">{s.description}</div>
          ) : null}
        </Link>
      ),
    },
    {
      key: "category",
      header: "Category",
      cell: (s) =>
        s.category ? <Badge tone="violet">{s.category}</Badge> : "—",
    },
    {
      key: "status",
      header: "Status",
      cell: (s) => <StatusBadge status={s.status} />,
    },
    {
      key: "version",
      header: "Version",
      cell: (s) => `v${s.version}`,
      align: "right",
    },
    {
      key: "created",
      header: "Created",
      cell: (s) => new Date(s.created_at).toLocaleDateString(),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="SOPs"
        subtitle="Standard operating procedures that turn playbooks into repeatable workflows."
        actions={
          <Link
            href="/app/sops?create=sop"
            className="btn-primary h-9 px-4 text-sm"
          >
            New SOP
          </Link>
        }
      />
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        empty={
          <EmptyState
            icon={<BookOpenCheck className="h-5 w-5" />}
            title="No SOPs yet"
            description="Document your processes so they run consistently every time."
            action={
              <Link href="/app/sops?create=sop" className="btn-primary">
                Create SOP
              </Link>
            }
          />
        }
      />
      <SopDrawer />
    </div>
  );
}
