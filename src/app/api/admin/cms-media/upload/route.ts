import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertSuperAdmin } from "@/lib/auth/super-admin";
import { recordAudit } from "@/lib/auth/audit";
import { sanitizeSvg, looksLikeSvg } from "@/lib/cms/svg-sanitize";

/**
 * Super-admin-only CMS media upload.
 *
 * Accepts a multipart form with:
 *   - file: the binary
 *   - alt_text (optional)
 *   - label (optional)
 *   - asset_type (optional) — defaults to "image"
 *
 * Pipeline:
 *   1. Verify super-admin (env + DB flag).
 *   2. Check MIME against the allowlist.
 *   3. For SVG MIME: read text, run `sanitizeSvg` server-side, reject if
 *      `<script>` / `<foreignObject>` / event handlers / remote refs are
 *      present. Re-upload the sanitized markup, not the original bytes.
 *   4. Upload via the service-role admin client to `workspace-logos`
 *      (public bucket) under `platform-cms/<timestamp>-<safe-name>`.
 *   5. Insert a `cms_assets` row marked `approved_for_use = true`
 *      (super-admin gate is the approval).
 *   6. Audit-log the upload and return the public URL.
 *
 * Why workspace-logos (not a new bucket)?
 *   - Avoids a Phase 3 migration.
 *   - Bucket is public-read; CMS media must be publicly fetchable.
 *   - Server-side upload uses the service-role client so the bucket's
 *     existing write policy (which is `auth.role() = 'authenticated'`) is
 *     bypassed safely under our super-admin gate.
 */

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB per upload
const ALLOWED_MIME = new Set([
  "image/png",
  "image/webp",
  "image/jpeg",
  "image/jpg",
  "image/svg+xml",
  "image/gif",
]);

export async function POST(req: NextRequest) {
  if (!supabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  let ctx;
  try {
    ctx = await assertSuperAdmin();
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message ?? "Not authorized" },
      { status: 403 }
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file" }, { status: 400 });
  }
  if (file.size === 0) {
    return NextResponse.json({ error: "Empty file" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: `File too large (max ${Math.round(MAX_BYTES / 1024 / 1024)} MB)` },
      { status: 413 }
    );
  }

  const mime = (file.type || "application/octet-stream").toLowerCase();
  if (!ALLOWED_MIME.has(mime)) {
    return NextResponse.json(
      { error: `MIME type not allowed: ${mime}` },
      { status: 415 }
    );
  }

  const altText = strOrNull(form.get("alt_text"));
  const label = strOrNull(form.get("label")) ?? file.name;
  const assetType = strOrNull(form.get("asset_type")) ?? "image";

  // SVG path: sanitize before upload. Reject on hostile content.
  let bodyBytes: ArrayBuffer | Blob = file;
  let sanitizationWarnings: string[] = [];
  if (mime === "image/svg+xml" || looksLikeSvg(await peekText(file))) {
    const raw = await file.text();
    const result = sanitizeSvg(raw, {
      rejectOn: ["script", "foreignObject", "event_handler"],
    });
    if (!result.ok || !result.svg) {
      return NextResponse.json(
        {
          error: "SVG rejected by sanitizer",
          reason: result.rejectionReason ?? "unknown",
          warnings: result.warnings,
        },
        { status: 400 }
      );
    }
    sanitizationWarnings = result.warnings;
    bodyBytes = new Blob([result.svg], { type: "image/svg+xml" });
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 120);
  const objectPath = `platform-cms/${Date.now()}-${safeName}`;
  const bucket = "workspace-logos";

  const admin = createAdminClient();
  const { error: uploadError } = await admin.storage
    .from(bucket)
    .upload(objectPath, bodyBytes, {
      contentType: mime,
      upsert: false,
    });
  if (uploadError) {
    return NextResponse.json(
      { error: `Storage upload failed: ${uploadError.message}` },
      { status: 500 }
    );
  }

  const { data: publicUrlData } = admin.storage.from(bucket).getPublicUrl(objectPath);
  const publicUrl = publicUrlData?.publicUrl ?? null;

  // Track the asset in cms_assets (super-admin gate doubles as approval).
  const supabase = await createServerClient();
  const { data: assetRow } = await supabase
    .from("cms_assets")
    .insert({
      name: label,
      file_path: `${bucket}/${objectPath}`,
      alt_text: altText,
      asset_type: assetType,
      usage_context: strOrNull(form.get("usage_context")) ?? "cms_block",
      source: mime === "image/svg+xml" ? "generated_custom_icon" : "user_provided",
      attribution_notes: sanitizationWarnings.length
        ? `SVG sanitized: ${sanitizationWarnings.join("; ")}`
        : null,
      approved_for_use: true,
      uploaded_by: ctx.user.id,
    })
    .select("id")
    .single();

  await recordAudit({
    workspaceId: null,
    action: "cms.media.upload",
    resource: assetRow ? `cms_asset:${(assetRow as { id: string }).id}` : `cms_asset:${objectPath}`,
    metadata: {
      bucket,
      path: objectPath,
      mime,
      bytes: file.size,
      sanitized: sanitizationWarnings.length > 0,
    },
  });

  return NextResponse.json({
    ok: true,
    url: publicUrl,
    path: objectPath,
    bucket,
    asset_id: assetRow ? (assetRow as { id: string }).id : null,
    sanitization_warnings: sanitizationWarnings,
  });
}

function strOrNull(raw: FormDataEntryValue | null): string | null {
  if (raw === null) return null;
  const s = String(raw).trim();
  return s.length > 0 ? s : null;
}

async function peekText(file: File): Promise<string> {
  // Read only the first 1KB to sniff for an SVG root without buffering big
  // binary files into memory.
  const slice = file.slice(0, 1024);
  try {
    return await slice.text();
  } catch {
    return "";
  }
}
