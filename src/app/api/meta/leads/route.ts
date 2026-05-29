import { NextResponse, type NextRequest } from "next/server";
import { env, isMetaLeadAdsConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { recordWebhookEvent } from "@/lib/webhooks";

// Meta Lead Ads webhook.
// GET: subscription verification (echo the hub.challenge).
// POST: event payload (verify X-Hub-Signature-256, fetch the lead from the
//       Graph API, persist into contacts + leads, scoped to the workspace
//       via meta_page_links).
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  if (!isMetaLeadAdsConfigured()) {
    return NextResponse.json({ error: "Meta not configured" }, { status: 503 });
  }
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === env.metaVerifyToken && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "verification_failed" }, { status: 403 });
}

interface MetaChange {
  field: string;
  value: {
    leadgen_id?: string;
    page_id?: string;
    form_id?: string;
    created_time?: number;
  };
}

interface MetaEntry {
  id: string;
  time: number;
  changes?: MetaChange[];
}

interface MetaPayload {
  object: string;
  entry: MetaEntry[];
}

interface LeadFieldData {
  name: string;
  values: string[];
}

interface MetaLead {
  id: string;
  created_time: string;
  ad_id?: string;
  form_id?: string;
  field_data?: LeadFieldData[];
}

export async function POST(request: NextRequest) {
  if (!isMetaLeadAdsConfigured()) {
    return NextResponse.json({ error: "Meta not configured" }, { status: 503 });
  }

  const signature = request.headers.get("x-hub-signature-256");
  const payload = await request.text();

  if (!(await verifyMetaSignature(payload, signature, env.metaAppSecret))) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  let body: MetaPayload;
  try {
    body = JSON.parse(payload) as MetaPayload;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  if (body.object !== "page") {
    return NextResponse.json({ received: true });
  }

  const admin = createAdminClient();

  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      if (change.field !== "leadgen") continue;
      const { leadgen_id, page_id, form_id } = change.value;
      if (!leadgen_id || !page_id) continue;

      // Idempotency: Meta retries leadgen deliveries. Dedup on leadgen_id so
      // we never create the same lead twice.
      const dedup = await recordWebhookEvent({
        provider: "meta_lead_ads",
        eventType: "leadgen",
        idempotencyKey: String(leadgen_id),
        signatureValid: true,
        payload: change,
      });
      if (dedup.alreadyProcessed) continue;

      // Map page → workspace
      const { data: link } = await admin
        .from("meta_page_links")
        .select("workspace_id,page_name")
        .eq("page_id", page_id)
        .maybeSingle();
      if (!link) {
        console.warn(
          `[meta] No workspace link for page_id=${page_id} (leadgen_id=${leadgen_id})`
        );
        continue;
      }
      await admin
        .from("meta_page_links")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("page_id", page_id);

      const lead = await fetchMetaLead(leadgen_id);
      if (!lead) continue;

      const fields = leadFieldMap(lead.field_data ?? []);
      const fullName = fields.full_name ?? fields.name ?? null;
      const [firstName, ...rest] = (fullName ?? "").split(/\s+/);

      const { data: contact } = await admin
        .from("contacts")
        .insert({
          workspace_id: link.workspace_id,
          first_name: firstName || null,
          last_name: rest.join(" ") || null,
          email: fields.email ?? null,
          phone: fields.phone_number ?? fields.phone ?? null,
          source: "meta_lead_ads",
        })
        .select("id")
        .single();

      await admin.from("leads").insert({
        workspace_id: link.workspace_id,
        contact_id: contact?.id ?? null,
        source: "meta_lead_ads",
        status: "new",
        notes: summarizeFields(fields),
      });

      await admin.from("activity_logs").insert({
        workspace_id: link.workspace_id,
        actor_id: null,
        entity_type: "lead",
        entity_id: contact?.id ?? null,
        action: "captured_from_meta",
        metadata: { leadgen_id, page_id, form_id, ad_id: lead.ad_id },
      });
    }
  }

  return NextResponse.json({ received: true });
}

async function fetchMetaLead(leadgenId: string): Promise<MetaLead | null> {
  try {
    const url = new URL(`https://graph.facebook.com/v20.0/${leadgenId}`);
    url.searchParams.set(
      "fields",
      "id,created_time,ad_id,form_id,field_data"
    );
    url.searchParams.set("access_token", env.metaPageAccessToken);
    const res = await fetch(url);
    if (!res.ok) {
      console.error("[meta] lead fetch failed", res.status, await res.text());
      return null;
    }
    return (await res.json()) as MetaLead;
  } catch (err) {
    console.error("[meta] lead fetch error", err);
    return null;
  }
}

function leadFieldMap(fields: LeadFieldData[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of fields) {
    if (f.values?.length) out[f.name.toLowerCase()] = f.values[0];
  }
  return out;
}

function summarizeFields(fields: Record<string, string>): string {
  return Object.entries(fields)
    .filter(([k]) => !["email", "phone", "phone_number", "full_name", "name"].includes(k))
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");
}

async function verifyMetaSignature(
  payload: string,
  header: string | null,
  secret: string
): Promise<boolean> {
  if (!header || !header.startsWith("sha256=")) return false;
  const expected = header.slice("sha256=".length);
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const buf = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload)
  );
  const computed = Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  if (computed.length !== expected.length) return false;
  let mismatch = 0;
  for (let i = 0; i < computed.length; i++) {
    mismatch |= computed.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return mismatch === 0;
}
