"use client";

import { useRef, useState } from "react";
import { File as FileIcon, Loader2, UploadCloud } from "lucide-react";
import { getBrowserClient } from "@/lib/supabase/browser";

interface Props {
  /** Called after a successful upload with the created document row id. */
  onUploaded?: (result: { documentId: string; name: string }) => void;
  folder?: string | null;
  accept?: string;
  maxBytes?: number;
}

/**
 * Workspace document uploader. Uses the existing two-step signed-upload flow:
 *   1. POST /api/documents/signed-upload → { token, path, document_id }
 *   2. Browser uploads the bytes to the signed URL (uploadToSignedUrl)
 * The document row is pre-created server-side so it appears immediately.
 *
 * Reusable wherever workspace file attachment is needed (Documents, Media
 * Library, record attachments).
 */
export function FileUploader({
  onUploaded,
  folder,
  accept,
  maxBytes = 50 * 1024 * 1024,
}: Props) {
  const ref = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastName, setLastName] = useState<string | null>(null);

  async function upload(file: File) {
    setError(null);
    if (file.size > maxBytes) {
      setError(`File too large (max ${Math.round(maxBytes / 1024 / 1024)} MB)`);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/documents/signed-upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          mime_type: file.type || undefined,
          size_bytes: file.size,
          folder: folder ?? undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        token?: string;
        path?: string;
        document_id?: string;
        error?: string;
      };
      if (!res.ok || !json.token || !json.path) {
        setError(json.error ?? "Could not start upload");
        return;
      }
      const supabase = getBrowserClient();
      const { error: upErr } = await supabase.storage
        .from("documents")
        .uploadToSignedUrl(json.path, json.token, file);
      if (upErr) {
        setError(upErr.message);
        return;
      }
      setLastName(file.name);
      if (json.document_id) {
        onUploaded?.({ documentId: json.document_id, name: file.name });
      }
    } catch {
      setError("Upload failed. Please try again.");
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void upload(f);
        }}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => ref.current?.click()}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand-border bg-brand-subtle px-4 py-8 text-sm text-brand-muted hover:border-brand-blue/40 hover:text-brand-ink disabled:opacity-60"
      >
        {busy ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <UploadCloud className="h-5 w-5" />
        )}
        {busy ? "Uploading…" : "Click to upload a file"}
      </button>
      {lastName ? (
        <p className="flex items-center gap-1.5 text-xs text-emerald-700">
          <FileIcon className="h-3.5 w-3.5" />
          Uploaded {lastName}
        </p>
      ) : null}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
