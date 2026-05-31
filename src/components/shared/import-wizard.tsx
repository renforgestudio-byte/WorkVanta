"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  Upload,
  ChevronLeft,
  ChevronRight,
  X,
  CheckCircle2,
  AlertCircle,
  FileText,
} from "lucide-react";
import {
  addImportRows,
  createImportJob,
  setImportJobStatus,
  type ImportJobRow,
} from "@/app/actions/imports";

type StepName = "upload" | "map" | "validate" | "confirm" | "done";

const STEPS: Array<{ name: StepName; label: string }> = [
  { name: "upload", label: "Upload" },
  { name: "map", label: "Map columns" },
  { name: "validate", label: "Validate" },
  { name: "confirm", label: "Confirm" },
];

const ENTITY_TARGET_FIELDS = {
  leads: ["first_name", "last_name", "email", "phone", "company", "source", "notes"],
  contacts: ["first_name", "last_name", "email", "phone", "title", "tags"],
  companies: ["name", "industry", "website", "phone", "city", "state"],
  clients: ["name", "status", "renewal_date", "account_value"],
  tasks: ["title", "status", "priority", "project", "due_date"],
  deals: ["title", "value", "currency", "expected_close_date", "stage"],
  properties: ["name", "address", "city", "state", "zip", "type", "status"],
  patients: ["first_name", "last_name", "date_of_birth", "email", "phone", "mrn"],
} satisfies Record<string, string[]>;

interface ImportWizardProps {
  entityType: keyof typeof ENTITY_TARGET_FIELDS;
  open: boolean;
  onClose: () => void;
}

export function ImportWizard({
  entityType,
  open,
  onClose,
}: ImportWizardProps) {
  const [step, setStep] = useState<StepName>("upload");
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<Record<string, string>[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [job, setJob] = useState<ImportJobRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (!open) {
      setStep("upload");
      setCsvHeaders([]);
      setCsvRows([]);
      setFileName(null);
      setMapping({});
      setJob(null);
      setError(null);
      return;
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function onFile(file: File) {
    setError(null);
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const parsed = parseCsv(text);
      if (parsed.rows.length === 0) {
        setError("File is empty or could not be parsed.");
        return;
      }
      setCsvHeaders(parsed.headers);
      setCsvRows(parsed.rows.slice(0, 5000)); // hard cap client-side
      // Auto-map header→target when header name matches exactly.
      const auto: Record<string, string> = {};
      const targets = ENTITY_TARGET_FIELDS[entityType] ?? [];
      for (const header of parsed.headers) {
        const norm = header.toLowerCase().replaceAll(" ", "_");
        if (targets.includes(norm)) auto[header] = norm;
      }
      setMapping(auto);
      setStep("map");
    };
    reader.onerror = () => setError("Could not read file.");
    reader.readAsText(file);
  }

  function unmappedRequiredCount() {
    const mapped = new Set(Object.values(mapping).filter(Boolean));
    // We just count distinct mapped targets; required-field strictness is
    // enforced server-side by the per-entity service when the worker runs.
    return Math.max(0, 1 - mapped.size); // at minimum 1 mapping required
  }

  function validationErrors(): string[] {
    const errs: string[] = [];
    if (csvRows.length === 0) errs.push("No rows to import.");
    if (Object.values(mapping).filter(Boolean).length === 0) {
      errs.push("Map at least one column to a target field.");
    }
    // Per-row checks: required emails look like emails, etc.
    let invalidEmails = 0;
    for (const row of csvRows.slice(0, 500)) {
      const emailHeader = Object.keys(mapping).find(
        (h) => mapping[h] === "email"
      );
      if (emailHeader && row[emailHeader]) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row[emailHeader])) invalidEmails++;
      }
    }
    if (invalidEmails > 0)
      errs.push(`${invalidEmails} row(s) have invalid-looking email values.`);
    return errs;
  }

  async function startImport() {
    setError(null);
    startTransition(async () => {
      const created = await createImportJob({
        entity_type: entityType,
        source: "csv",
        source_metadata: { filename: fileName ?? "upload.csv" },
        column_mapping: mapping,
        total_rows: csvRows.length,
        options: {},
      });
      if ("error" in created && created.error) {
        setError(created.error);
        return;
      }
      if (!created.job) {
        setError("Could not create import job.");
        return;
      }
      const jobId = created.job.id;

      // Push rows in 500-row batches.
      const BATCH = 500;
      for (let i = 0; i < csvRows.length; i += BATCH) {
        const batch = csvRows.slice(i, i + BATCH).map((raw, idx) => ({
          row_number: i + idx,
          raw,
        }));
        const r = await addImportRows({ job_id: jobId, rows: batch });
        if ("error" in r && r.error) {
          setError(r.error);
          await setImportJobStatus({ job_id: jobId, status: "failed", error_message: r.error });
          return;
        }
      }

      // Leave status as 'queued' — the import worker (Phase 5+) will pick it up.
      setJob(created.job);
      setStep("done");
    });
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center px-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Import ${entityType}`}
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-2xl overflow-hidden rounded-xl border border-brand-border bg-brand-surface shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-brand-border px-5 py-3">
          <div>
            <h2 className="text-base font-semibold text-brand-deep capitalize">
              Import {entityType}
            </h2>
            <p className="text-xs text-brand-muted">
              CSV upload, column mapping, validation, then queued for processing.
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

        {/* Stepper */}
        <div className="flex items-center gap-2 border-b border-brand-border px-5 py-2 text-[11px] text-brand-muted">
          {STEPS.map((s, idx) => {
            const current = STEPS.findIndex((x) => x.name === step);
            const isActive = STEPS[current]?.name === s.name;
            const isPast = idx < current;
            return (
              <div key={s.name} className="flex items-center gap-1.5">
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${
                    isActive
                      ? "bg-brand-blue text-white"
                      : isPast
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-brand-muted"
                  }`}
                >
                  {isPast ? "✓" : idx + 1}
                </span>
                <span
                  className={isActive ? "font-medium text-brand-deep" : ""}
                >
                  {s.label}
                </span>
                {idx < STEPS.length - 1 ? (
                  <ChevronRight className="h-3 w-3" />
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="max-h-[60vh] overflow-y-auto px-5 py-4">
          {step === "upload" ? (
            <UploadStep onFile={onFile} fileName={fileName} error={error} />
          ) : step === "map" ? (
            <MapStep
              headers={csvHeaders}
              mapping={mapping}
              setMapping={setMapping}
              targetFields={ENTITY_TARGET_FIELDS[entityType] ?? []}
              previewRows={csvRows.slice(0, 3)}
            />
          ) : step === "validate" ? (
            <ValidateStep errors={validationErrors()} rowCount={csvRows.length} />
          ) : step === "confirm" ? (
            <ConfirmStep
              rowCount={csvRows.length}
              entityType={entityType}
              mapping={mapping}
            />
          ) : (
            <DoneStep job={job} error={error} />
          )}
        </div>

        {step !== "done" ? (
          <div className="flex items-center justify-between gap-2 border-t border-brand-border bg-brand-subtle px-5 py-3">
            <button
              type="button"
              onClick={() => {
                const idx = STEPS.findIndex((s) => s.name === step);
                if (idx > 0) setStep(STEPS[idx - 1].name);
              }}
              disabled={step === "upload"}
              className="btn-secondary h-9 px-3 text-sm disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </button>
            {step === "confirm" ? (
              <button
                type="button"
                onClick={startImport}
                className="btn-primary h-9 px-3 text-sm"
              >
                <Upload className="h-4 w-4" />
                Start import
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const idx = STEPS.findIndex((s) => s.name === step);
                  if (idx < STEPS.length - 1) {
                    // From validate, only proceed if no errors.
                    if (step === "validate" && validationErrors().length > 0) return;
                    if (step === "map" && unmappedRequiredCount() > 0) return;
                    setStep(STEPS[idx + 1].name);
                  }
                }}
                disabled={
                  (step === "upload" && csvHeaders.length === 0) ||
                  (step === "map" && unmappedRequiredCount() > 0) ||
                  (step === "validate" && validationErrors().length > 0)
                }
                className="btn-primary h-9 px-3 text-sm disabled:opacity-50"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function UploadStep({
  onFile,
  fileName,
  error,
}: {
  onFile: (f: File) => void;
  fileName: string | null;
  error: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div>
      <label
        className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-border bg-brand-subtle px-6 py-8 text-center hover:border-brand-blue/60 hover:bg-brand-blue/5"
      >
        <Upload className="h-6 w-6 text-brand-muted" />
        <div className="text-sm font-medium text-brand-ink">
          Click to select a CSV file
        </div>
        <div className="text-xs text-brand-muted">
          UTF-8 encoded, first row = headers. Up to 5,000 rows per upload.
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
          }}
        />
      </label>
      {fileName ? (
        <div className="mt-3 flex items-center gap-2 text-xs text-brand-muted">
          <FileText className="h-4 w-4" />
          {fileName}
        </div>
      ) : null}
      {error ? (
        <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      ) : null}
    </div>
  );
}

function MapStep({
  headers,
  mapping,
  setMapping,
  targetFields,
  previewRows,
}: {
  headers: string[];
  mapping: Record<string, string>;
  setMapping: (m: Record<string, string>) => void;
  targetFields: string[];
  previewRows: Record<string, string>[];
}) {
  return (
    <div>
      <p className="mb-3 text-xs text-brand-muted">
        Map each CSV column to a target field. Leave as <em>Skip</em> to ignore.
      </p>
      <div className="overflow-hidden rounded-lg border border-brand-border">
        <table className="w-full text-sm">
          <thead className="bg-brand-subtle text-xs text-brand-muted">
            <tr>
              <th className="px-3 py-2 text-left">CSV column</th>
              <th className="px-3 py-2 text-left">Sample</th>
              <th className="px-3 py-2 text-left">Maps to</th>
            </tr>
          </thead>
          <tbody>
            {headers.map((h) => (
              <tr key={h} className="border-t border-brand-border">
                <td className="px-3 py-2 text-brand-ink">{h}</td>
                <td className="px-3 py-2 text-brand-muted">
                  {previewRows[0]?.[h] ?? "—"}
                </td>
                <td className="px-3 py-2">
                  <select
                    value={mapping[h] ?? ""}
                    onChange={(e) =>
                      setMapping({ ...mapping, [h]: e.target.value })
                    }
                    className="input h-8 w-full text-sm"
                  >
                    <option value="">Skip</option>
                    {targetFields.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ValidateStep({
  errors,
  rowCount,
}: {
  errors: string[];
  rowCount: number;
}) {
  return (
    <div>
      <div className="mb-3 text-sm text-brand-ink">
        Parsed <strong>{rowCount.toLocaleString()}</strong> rows.
      </div>
      {errors.length === 0 ? (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4" />
          Validation passed.
        </div>
      ) : (
        <ul className="space-y-2">
          {errors.map((err, i) => (
            <li
              key={i}
              className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4" />
              {err}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ConfirmStep({
  rowCount,
  entityType,
  mapping,
}: {
  rowCount: number;
  entityType: string;
  mapping: Record<string, string>;
}) {
  const mapped = Object.entries(mapping).filter(([, v]) => v);
  return (
    <div className="space-y-3 text-sm">
      <div>
        About to queue an import of{" "}
        <strong>{rowCount.toLocaleString()}</strong>{" "}
        <span className="capitalize">{entityType}</span>.
      </div>
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
          Column mapping
        </div>
        <ul className="mt-1 space-y-1 text-xs text-brand-ink">
          {mapped.map(([from, to]) => (
            <li key={from}>
              <code>{from}</code> → <code>{to}</code>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-lg bg-brand-subtle px-3 py-2 text-xs text-brand-muted">
        Rows are saved to the import_jobs table. The import worker creates the
        actual records (entity creation runs in Phase 5+).
      </div>
    </div>
  );
}

function DoneStep({
  job,
  error,
}: {
  job: ImportJobRow | null;
  error: string | null;
}) {
  if (error) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-3 text-sm text-rose-700">
        <div className="font-semibold">Import failed.</div>
        <div className="text-xs">{error}</div>
      </div>
    );
  }
  if (!job) return null;
  return (
    <div>
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm text-emerald-900">
        <div className="font-semibold">Import queued.</div>
        <div className="text-xs">
          Job <code className="rounded bg-brand-surface px-1 py-0.5">{job.id.slice(0, 8)}</code>
          {" · "}status: <span className="capitalize">{job.status}</span>
          {" · "}
          {job.total_rows ?? 0} rows captured.
        </div>
      </div>
    </div>
  );
}

// Minimal CSV parser — handles quoted fields and embedded commas/quotes.
function parseCsv(text: string): {
  headers: string[];
  rows: Record<string, string>[];
} {
  const out: string[][] = [];
  let cur: string[] = [];
  let cell = "";
  let inQuotes = false;
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      cell += ch;
      i++;
    } else {
      if (ch === '"') {
        inQuotes = true;
        i++;
      } else if (ch === ",") {
        cur.push(cell);
        cell = "";
        i++;
      } else if (ch === "\n") {
        cur.push(cell);
        out.push(cur);
        cur = [];
        cell = "";
        i++;
      } else if (ch === "\r") {
        i++;
      } else {
        cell += ch;
        i++;
      }
    }
  }
  if (cell.length > 0 || cur.length > 0) {
    cur.push(cell);
    out.push(cur);
  }
  if (out.length === 0) return { headers: [], rows: [] };
  const headers = (out[0] ?? []).map((h) => h.trim());
  const rows: Record<string, string>[] = [];
  for (let r = 1; r < out.length; r++) {
    const arr = out[r];
    if (arr.length === 1 && arr[0] === "") continue; // skip blank line
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = (arr[c] ?? "").trim();
    }
    rows.push(obj);
  }
  return { headers, rows };
}
