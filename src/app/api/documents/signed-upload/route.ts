import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

const schema = z.object({
  filename: z.string().min(1).max(200),
  mime_type: z.string().max(120).optional(),
  size_bytes: z.number().int().min(1).max(200 * 1024 * 1024).optional(),
  folder: z.string().max(80).optional().nullable(),
});

export async function POST(request: NextRequest) {
  if (!supabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const ctx = await requireWorkspaceContext();
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid payload" },
      { status: 400 }
    );
  }

  const supabase = await createServerClient();
  const safeName = parsed.data.filename.replace(/[^a-zA-Z0-9._-]+/g, "_");
  const objectPath = `${ctx.workspace.id}/${Date.now()}-${safeName}`;

  const { data, error } = await supabase.storage
    .from("documents")
    .createSignedUploadUrl(objectPath);

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "Could not create signed URL" },
      { status: 500 }
    );
  }

  // Pre-create the document row so it's visible immediately after upload.
  const { data: doc, error: docErr } = await supabase
    .from("documents")
    .insert({
      workspace_id: ctx.workspace.id,
      name: parsed.data.filename,
      storage_bucket: "documents",
      storage_path: objectPath,
      mime_type: parsed.data.mime_type ?? null,
      size_bytes: parsed.data.size_bytes ?? null,
      folder: parsed.data.folder ?? null,
      created_by: ctx.user.id,
    })
    .select("id")
    .single();

  if (docErr || !doc) {
    return NextResponse.json(
      { error: docErr?.message ?? "Could not persist document row" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    token: data.token,
    path: data.path,
    document_id: doc.id,
  });
}
