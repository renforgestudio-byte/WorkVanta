import Link from "next/link";
import { FileText, Cloud } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState, SetupRequiredState } from "@/components/ui/empty-state";
import { isSupabaseConfigured } from "@/lib/env";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listDocuments } from "@/lib/services";
import { DocumentDrawer } from "@/components/create/document-drawer";

type Doc = {
  id: string;
  name: string;
  description: string | null;
  folder: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  storage_path: string | null;
  created_at: string;
};

function bytes(n: number | null) {
  if (!n) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(1)} ${units[i]}`;
}

export default async function DocumentsPage() {
  const ctx = await requireWorkspaceContext();
  const docs = (await listDocuments(ctx.workspace.id)) as Doc[];
  const supabaseReady = isSupabaseConfigured();

  const columns: Column<Doc>[] = [
    {
      key: "name",
      header: "Name",
      cell: (d) => (
        <div>
          <div className="font-medium text-brand-deep">{d.name}</div>
          {d.description ? (
            <div className="text-xs text-brand-muted">{d.description}</div>
          ) : null}
        </div>
      ),
    },
    { key: "folder", header: "Folder", cell: (d) => d.folder ?? "—" },
    { key: "mime", header: "Type", cell: (d) => d.mime_type ?? "—" },
    { key: "size", header: "Size", cell: (d) => bytes(d.size_bytes), align: "right" },
    {
      key: "uploaded",
      header: "Uploaded",
      cell: (d) => new Date(d.created_at).toLocaleDateString(),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Documents"
        subtitle="Centralized document library powered by Supabase Storage."
        actions={
          <Link
            href="/app/documents?create=document"
            className="btn-primary h-9 px-4 text-sm"
          >
            Upload
          </Link>
        }
      />

      {!supabaseReady ? (
        <SetupRequiredState
          title="Storage not configured"
          description="Documents require Supabase Storage. Configure your Supabase project and run the storage migration to enable uploads."
          cta="Add Supabase env vars"
        />
      ) : null}

      <DataTable
        columns={columns}
        rows={docs}
        getRowKey={(d) => d.id}
        empty={
          <EmptyState
            icon={<FileText className="h-5 w-5" />}
            title="No documents yet"
            description="Upload contracts, proposals, photos, and reference materials."
            action={
              supabaseReady ? (
                <Link
                  href="/app/documents?create=document"
                  className="btn-primary"
                >
                  Upload document
                </Link>
              ) : (
                <span className="text-xs text-brand-muted">
                  <Cloud className="mr-1 inline h-3 w-3" />
                  Storage not configured
                </span>
              )
            }
          />
        }
      />
      {supabaseReady ? <DocumentDrawer /> : null}
    </div>
  );
}
