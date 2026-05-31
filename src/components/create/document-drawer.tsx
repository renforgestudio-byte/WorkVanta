"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, UploadCloud } from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { Field } from "@/components/ui/form-field";
import { getBrowserClient } from "@/lib/supabase/browser";

export function DocumentDrawer() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [folder, setFolder] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function handleUpload() {
    if (!file) {
      setError("Choose a file first.");
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        const signedRes = await fetch("/api/documents/signed-upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename: file.name,
            mime_type: file.type || undefined,
            size_bytes: file.size,
            folder: folder.trim() || undefined,
          }),
        });
        if (!signedRes.ok) {
          const body = await signedRes.json().catch(() => ({}));
          throw new Error(body.error ?? `Upload not allowed (${signedRes.status})`);
        }
        const { token, path } = (await signedRes.json()) as {
          token: string;
          path: string;
        };

        const supabase = getBrowserClient();
        const { error: upErr } = await supabase.storage
          .from("documents")
          .uploadToSignedUrl(path, token, file);
        if (upErr) throw upErr;

        setFile(null);
        setFolder("");
        router.replace("/app/documents");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      }
    });
  }

  return (
    <Drawer paramName="create" match="document" title="Upload document">
      <div className="space-y-4">
        <label
          htmlFor="upload-input"
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-border bg-brand-subtle px-6 py-12 text-center"
        >
          <UploadCloud className="h-6 w-6 text-brand-blue" />
          <div className="text-sm font-medium text-brand-deep">
            {file ? file.name : "Click to choose a file"}
          </div>
          <div className="text-xs text-brand-muted">
            {file
              ? `${(file.size / 1024).toFixed(1)} KB`
              : "PDFs, images, documents up to 200MB"}
          </div>
          <input
            id="upload-input"
            type="file"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>

        <Field
          label="Folder"
          name="folder"
          placeholder="Contracts, Listings, …"
          value={folder}
          onChange={(e) => setFolder(e.target.value)}
        />

        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        ) : null}

        <button
          type="button"
          disabled={pending || !file}
          onClick={handleUpload}
          className="btn-primary w-full"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Upload document
        </button>
      </div>
    </Drawer>
  );
}
