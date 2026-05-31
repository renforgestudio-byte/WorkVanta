"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Download, X, FileSpreadsheet, FileText, FileJson, FileImage } from "lucide-react";
import {
  createExportJob,
  type ExportFormat,
  type ExportJobRow,
} from "@/app/actions/exports";

const FORMAT_OPTIONS: Array<{
  value: ExportFormat;
  label: string;
  icon: typeof Download;
  description: string;
}> = [
  { value: "csv", label: "CSV", icon: FileText, description: "Comma-separated values for spreadsheets." },
  { value: "xlsx", label: "Excel (.xlsx)", icon: FileSpreadsheet, description: "Microsoft Excel workbook." },
  { value: "json", label: "JSON", icon: FileJson, description: "Raw structured data for APIs." },
  { value: "pdf", label: "PDF", icon: FileImage, description: "Print-ready summary." },
];

interface ExportModalProps {
  entityType: string;
  /** Optional preset filters (e.g. current URL search params). */
  filters?: Record<string, unknown>;
  /** Optional preset visible columns. */
  columns?: string[];
  savedViewId?: string | null;
  open: boolean;
  onClose: () => void;
}

export function ExportModal({
  entityType,
  filters = {},
  columns = [],
  savedViewId = null,
  open,
  onClose,
}: ExportModalProps) {
  const [format, setFormat] = useState<ExportFormat>("csv");
  const [job, setJob] = useState<ExportJobRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const dialogRef = useRef<HTMLDivElement | null>(null);

  // ESC closes; click-outside closes; reset on open.
  useEffect(() => {
    if (!open) return;
    setJob(null);
    setError(null);
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function onExport() {
    setError(null);
    startTransition(async () => {
      const res = await createExportJob({
        entity_type: entityType as Parameters<typeof createExportJob>[0]["entity_type"],
        format,
        filters,
        columns,
        saved_view_id: savedViewId,
      });
      if ("ok" in res && res.ok && res.job) {
        setJob(res.job);
      } else if ("error" in res && res.error) {
        setError(res.error);
      }
    });
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Export"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm" />
      <div
        ref={dialogRef}
        className="relative w-full max-w-md overflow-hidden rounded-xl border border-brand-border bg-brand-surface shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-brand-border px-5 py-3">
          <div>
            <h2 className="text-base font-semibold text-brand-deep">
              Export {prettyEntity(entityType)}
            </h2>
            <p className="text-xs text-brand-muted">
              Current filters and columns will be applied.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-brand-muted hover:text-brand-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-4">
          {job ? (
            <JobStatusView job={job} onClose={onClose} />
          ) : (
            <>
              <fieldset>
                <legend className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                  Format
                </legend>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {FORMAT_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const selected = format === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`flex cursor-pointer items-start gap-2 rounded-lg border p-3 transition ${
                          selected
                            ? "border-brand-blue bg-brand-blue/5"
                            : "border-brand-border bg-brand-surface hover:bg-brand-subtle"
                        }`}
                      >
                        <input
                          type="radio"
                          name="format"
                          value={opt.value}
                          checked={selected}
                          onChange={() => setFormat(opt.value)}
                          className="mt-0.5"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-sm font-medium text-brand-ink">
                            <Icon className="h-4 w-4 text-brand-muted" />
                            {opt.label}
                          </div>
                          <div className="text-[11px] text-brand-muted">
                            {opt.description}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div className="mt-4 rounded-lg bg-brand-subtle px-3 py-2 text-xs text-brand-muted">
                Exports run in the background. The download link expires in
                7 days. Status updates appear in /app/reports once the job
                runner ships (see Phase 2 handoff).
              </div>

              {error ? (
                <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              ) : null}
            </>
          )}
        </div>

        {!job ? (
          <div className="flex items-center justify-end gap-2 border-t border-brand-border bg-brand-subtle px-5 py-3">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary h-9 px-3 text-sm"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onExport}
              className="btn-primary h-9 px-3 text-sm"
            >
              <Download className="h-4 w-4" />
              Queue export
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function JobStatusView({
  job,
  onClose,
}: {
  job: ExportJobRow;
  onClose: () => void;
}) {
  return (
    <div>
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm text-emerald-900">
        <div className="font-semibold">Export queued.</div>
        <div className="text-xs">
          Job <code className="rounded bg-brand-surface px-1 py-0.5">{job.id.slice(0, 8)}</code>
          {" · "}status: <span className="capitalize">{job.status}</span>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="btn-primary h-9 px-3 text-sm"
        >
          Done
        </button>
      </div>
    </div>
  );
}

function prettyEntity(s: string): string {
  return s.replaceAll("_", " ");
}
