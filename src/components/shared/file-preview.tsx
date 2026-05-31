import {
  FileArchive,
  FileImage,
  FileSpreadsheet,
  FileText,
  File as FileIcon,
  Lock,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

function iconFor(mime: string | null) {
  if (!mime) return FileIcon;
  if (mime.startsWith("image/")) return FileImage;
  if (mime.includes("pdf") || mime.includes("word") || mime.startsWith("text/"))
    return FileText;
  if (mime.includes("sheet") || mime.includes("csv") || mime.includes("excel"))
    return FileSpreadsheet;
  if (mime.includes("zip") || mime.includes("compressed")) return FileArchive;
  return FileIcon;
}

function humanSize(bytes: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * Compact file preview row. Images render a thumbnail when a public URL is
 * provided; everything else shows a type icon + size. Used in Documents,
 * Media Library, and record attachment lists.
 */
export function FilePreview({
  name,
  mimeType,
  sizeBytes,
  url,
  className,
  action,
}: {
  name: string;
  mimeType: string | null;
  sizeBytes?: number | null;
  url?: string | null;
  className?: string;
  action?: React.ReactNode;
}) {
  const Icon = iconFor(mimeType);
  const isImage = mimeType?.startsWith("image/") && url;
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl border border-brand-border bg-brand-surface p-3",
        className
      )}
    >
      {isImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url!}
          alt={name}
          className="h-10 w-10 shrink-0 rounded-lg border border-brand-border object-cover"
        />
      ) : (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-brand-muted">
          <Icon className="h-5 w-5" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-brand-deep">{name}</div>
        <div className="text-xs text-brand-muted">
          {[mimeType, humanSize(sizeBytes ?? null)].filter(Boolean).join(" · ")}
        </div>
      </div>
      {action}
    </div>
  );
}

/**
 * Small badge showing a file's access level (from `file_permissions.access`
 * or a derived scope). Pure display.
 */
export function FilePermissionBadge({
  access,
}: {
  access: "view" | "edit" | "owner" | "workspace" | "private";
}) {
  const config = {
    owner: { label: "Owner", icon: Lock, cls: "bg-violet-50 text-violet-700" },
    edit: { label: "Can edit", icon: Users, cls: "bg-blue-50 text-blue-700" },
    view: { label: "Can view", icon: Users, cls: "bg-slate-100 text-slate-700" },
    workspace: { label: "Workspace", icon: Users, cls: "bg-emerald-50 text-emerald-700" },
    private: { label: "Private", icon: Lock, cls: "bg-amber-50 text-amber-700" },
  }[access];
  const Icon = config.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
        config.cls
      )}
    >
      <Icon className="h-3 w-3" />
      {config.label}
    </span>
  );
}
