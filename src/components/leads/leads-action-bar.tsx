"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Download, Plus, Upload } from "lucide-react";
import { ExportModal } from "@/components/shared/export-modal";
import { ImportWizard } from "@/components/shared/import-wizard";

/**
 * Action bar for the Leads index page. Mounts Import/Export modals and
 * exposes the "New Lead" link. Pure client component so it can manage modal
 * open state without dragging the SSR data fetch into a client tree.
 */
export function LeadsActionBar() {
  const [importOpen, setImportOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const params = useSearchParams();

  // Snapshot the current URL filters so exports honor them.
  const filters: Record<string, string> = {};
  ["q", "status", "source", "assignee", "from", "to", "sort", "sortDir"].forEach((k) => {
    const v = params.get(k);
    if (v) filters[k] = v;
  });
  const savedViewId = params.get("view");

  return (
    <>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setImportOpen(true)}
          className="btn-secondary h-9 px-3 text-sm"
        >
          <Upload className="h-4 w-4" />
          Import
        </button>
        <button
          type="button"
          onClick={() => setExportOpen(true)}
          className="btn-secondary h-9 px-3 text-sm"
        >
          <Download className="h-4 w-4" />
          Export
        </button>
        <Link
          href="/app/leads?create=lead"
          className="btn-primary h-9 px-3 text-sm"
        >
          <Plus className="h-4 w-4" />
          New Lead
        </Link>
      </div>

      <ImportWizard
        entityType="leads"
        open={importOpen}
        onClose={() => setImportOpen(false)}
      />
      <ExportModal
        entityType="leads"
        filters={filters}
        savedViewId={savedViewId}
        open={exportOpen}
        onClose={() => setExportOpen(false)}
      />
    </>
  );
}
