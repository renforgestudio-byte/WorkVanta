"use client";

import { useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";

interface Props {
  /** Called with the public URL once upload completes. */
  onUploaded: (url: string) => void;
  /** Optional label hint to send to the upload API. */
  label?: string;
  /** Optional alt text. */
  altText?: string;
  /** Restrict file types — defaults to images. */
  accept?: string;
  /** Compact / inline button vs a wider drop zone. Defaults to "button". */
  variant?: "button" | "zone";
}

/**
 * Super-admin-only client-side picker that uploads a single file to
 * `/api/admin/cms-media/upload` and reports back the public URL. SVG safety
 * is enforced server-side; the picker shows the sanitizer's warnings inline
 * if any cleanup happened.
 *
 * Mount next to a URL TextField in the block editor so admins can either
 * paste a known URL or upload directly.
 */
export function CmsMediaPicker({
  onUploaded,
  label,
  altText,
  accept = "image/png,image/webp,image/jpeg,image/svg+xml,image/gif",
  variant = "button",
}: Props) {
  const ref = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);

  async function pickAndUpload(file: File) {
    setBusy(true);
    setError(null);
    setWarnings([]);
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (label) fd.append("label", label);
      if (altText) fd.append("alt_text", altText);
      const res = await fetch("/api/admin/cms-media/upload", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        url?: string;
        error?: string;
        sanitization_warnings?: string[];
      };
      if (!res.ok || !json.url) {
        setError(json.error ?? `Upload failed (${res.status})`);
        return;
      }
      if (json.sanitization_warnings && json.sanitization_warnings.length > 0) {
        setWarnings(json.sanitization_warnings);
      }
      onUploaded(json.url);
    } catch {
      setError("Network error during upload.");
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  }

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) void pickAndUpload(f);
  }

  return (
    <div className="space-y-1">
      <input
        ref={ref}
        type="file"
        accept={accept}
        onChange={onChange}
        className="hidden"
      />
      {variant === "zone" ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => ref.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand-border bg-brand-subtle px-4 py-6 text-sm text-brand-muted hover:border-brand-blue/40 hover:text-brand-ink disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
          {busy ? "Uploading…" : "Upload PNG/WebP/SVG"}
        </button>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => ref.current?.click()}
          className="inline-flex h-8 items-center gap-1 rounded-md border border-brand-border bg-brand-surface px-2.5 text-xs font-medium text-brand-ink hover:bg-brand-subtle disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Upload className="h-3 w-3" />
          )}
          {busy ? "Uploading…" : "Upload"}
        </button>
      )}
      {error ? (
        <div role="alert" className="text-[11px] text-red-700">
          {error}
        </div>
      ) : null}
      {warnings.length > 0 ? (
        <div className="text-[11px] text-amber-700">
          SVG sanitized: {warnings.join("; ")}
        </div>
      ) : null}
    </div>
  );
}
