import { ImageIcon } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { FileUploader } from "@/components/shared/file-uploader";
import { FilePreview } from "@/components/shared/file-preview";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { listMediaFiles } from "@/lib/services";

export const metadata = { title: "Media Library" };

interface MediaRow {
  id: string;
  name: string;
  mime_type: string | null;
  size_bytes: number | null;
  storage_path: string;
  folder: string | null;
  created_at: string;
}

export default async function MediaLibraryPage() {
  const ctx = await requireWorkspaceContext();
  const rows = (await listMediaFiles(ctx.workspace.id)) as MediaRow[];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Media Library"
        subtitle="Images, documents, and files shared across your workspace."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {rows.length === 0 ? (
            <EmptyState
              icon={<ImageIcon className="h-5 w-5" />}
              title="No files yet"
              description="Upload images and documents to reuse across campaigns, SOPs, and records."
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {rows.map((f) => (
                <FilePreview
                  key={f.id}
                  name={f.name}
                  mimeType={f.mime_type}
                  sizeBytes={f.size_bytes}
                />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <h3 className="mb-3 text-sm font-semibold text-brand-deep">
              Upload
            </h3>
            <FileUploader folder="media-library" />
            <p className="mt-3 text-xs text-brand-muted">
              Files are stored in your workspace&apos;s private bucket and
              scoped by workspace. Max 50 MB per file.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
