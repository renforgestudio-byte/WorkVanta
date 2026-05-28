import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";

/**
 * Public form submission endpoint. Looks up the form by slug, checks it's
 * published + public, validates the payload against `form_fields`, and
 * inserts into `form_submissions`.
 *
 * RLS (migration 0017 `form_subs public insert` policy) allows anonymous
 * inserts when the form's visibility is `public` or `password_protected` and
 * its status is `published`. We re-check the same constraints here so a
 * compromised public client can't poll for draft forms.
 */
export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ slug: string }> }
) {
  if (!supabaseConfigured()) {
    return NextResponse.json(
      { error: "Database not configured." },
      { status: 503 }
    );
  }
  const { slug } = await ctx.params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = SubmitBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", errors: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const supabase = await createServerClient();
  const { data: formRow } = await supabase
    .from("forms")
    .select("id, workspace_id, name, status, visibility, success_message, submission_limit")
    .eq("slug", slug)
    .maybeSingle();

  type Form = {
    id: string;
    workspace_id: string;
    name: string;
    status: string;
    visibility: string;
    success_message: string | null;
    submission_limit: number | null;
  };
  const form = formRow as Form | null;
  if (!form) return NextResponse.json({ error: "Form not found" }, { status: 404 });
  if (form.status !== "published")
    return NextResponse.json({ error: "Form is not published" }, { status: 403 });
  if (form.visibility !== "public" && form.visibility !== "password_protected")
    return NextResponse.json({ error: "Form is not public" }, { status: 403 });

  // Validate against the form's declared fields.
  const { data: fieldsRows } = await supabase
    .from("form_fields")
    .select("key, label, field_type, required, validation_json, options_json")
    .eq("form_id", form.id)
    .order("position", { ascending: true });

  type FieldDef = {
    key: string;
    label: string;
    field_type: string;
    required: boolean;
    validation_json: Record<string, unknown> | null;
    options_json: unknown[] | null;
  };
  const fields = (fieldsRows ?? []) as FieldDef[];

  const fieldErrors: Record<string, string> = {};
  const cleaned: Record<string, unknown> = {};
  const payload = parsed.data.values ?? {};

  for (const f of fields) {
    const raw = payload[f.key];
    const present = raw !== undefined && raw !== null && raw !== "";
    if (f.required && !present) {
      fieldErrors[f.key] = `${f.label} is required.`;
      continue;
    }
    if (!present) continue;

    // Per-type checks (lightweight — server is the security boundary).
    switch (f.field_type) {
      case "email": {
        const ok = z.string().email().safeParse(String(raw));
        if (!ok.success) fieldErrors[f.key] = "Enter a valid email address.";
        else cleaned[f.key] = String(raw);
        break;
      }
      case "phone":
      case "text":
      case "textarea":
      case "hidden":
      case "section_header":
        cleaned[f.key] = String(raw);
        break;
      case "number":
      case "rating": {
        const n = Number(raw);
        if (!Number.isFinite(n)) fieldErrors[f.key] = "Enter a number.";
        else cleaned[f.key] = n;
        break;
      }
      case "date":
      case "time":
      case "datetime":
        cleaned[f.key] = String(raw);
        break;
      case "checkbox":
        cleaned[f.key] = Boolean(raw);
        break;
      case "select":
      case "radio": {
        const options = (f.options_json ?? []) as Array<
          string | { value: string }
        >;
        const allowed = new Set(
          options.map((o) =>
            typeof o === "string" ? o : String(o.value ?? "")
          )
        );
        if (allowed.size === 0 || allowed.has(String(raw))) {
          cleaned[f.key] = String(raw);
        } else {
          fieldErrors[f.key] = "Choose one of the allowed options.";
        }
        break;
      }
      case "multiselect": {
        if (!Array.isArray(raw)) {
          fieldErrors[f.key] = "Choose one or more options.";
        } else {
          cleaned[f.key] = raw.map((v) => String(v));
        }
        break;
      }
      default:
        cleaned[f.key] = raw;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return NextResponse.json(
      { error: "Validation failed", fieldErrors },
      { status: 400 }
    );
  }

  // Optional honeypot — reject if the disguised `_company_website` is filled.
  if (typeof payload._company_website === "string" && payload._company_website.length > 0) {
    // Silent success — don't tell the bot it was rejected.
    return NextResponse.json({ ok: true, message: form.success_message ?? "Thanks!" });
  }

  // Optional submission cap. Cheap check; production-grade rate limiting lives
  // upstream of this route.
  if (form.submission_limit && form.submission_limit > 0) {
    const { count } = await supabase
      .from("form_submissions")
      .select("id", { count: "exact", head: true })
      .eq("form_id", form.id);
    if (count !== null && count >= form.submission_limit) {
      return NextResponse.json(
        { error: "Submission limit reached." },
        { status: 429 }
      );
    }
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const userAgent = req.headers.get("user-agent") ?? null;

  const { error: insertError } = await supabase.from("form_submissions").insert({
    form_id: form.id,
    workspace_id: form.workspace_id,
    submitter_email: (cleaned.email as string | undefined) ?? null,
    submitter_name:
      (cleaned.name as string | undefined) ??
      (cleaned.full_name as string | undefined) ??
      null,
    payload_json: cleaned,
    source: parsed.data.source ?? "public_form",
    referrer_url: parsed.data.referrer ?? null,
    ip_address: ip,
    user_agent: userAgent,
  });

  if (insertError) {
    return NextResponse.json(
      { error: "Could not save submission." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: form.success_message ?? "Thanks — we'll be in touch shortly.",
  });
}

const SubmitBodySchema = z.object({
  values: z.record(z.string(), z.unknown()).default({}),
  source: z.string().max(40).optional(),
  referrer: z.string().max(500).optional(),
  _company_website: z.string().optional(), // honeypot — read from values too
});
