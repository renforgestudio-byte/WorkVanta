"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { assertPermission } from "@/lib/auth/permissions";
import { recordAudit } from "@/lib/auth/audit";

type Result = { ok?: true; id?: string; error?: string };

function strOrNull(raw: FormDataEntryValue | null): string | null {
  if (raw === null) return null;
  const s = String(raw).trim();
  return s.length > 0 ? s : null;
}

/**
 * Convert a lead into a client (and optionally an open deal). Marks the lead
 * converted, creates a client from the lead's contact/company, and — when a
 * deal title is supplied — opens a deal on the default pipeline's first stage.
 */
export async function convertLead(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "records.create");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const leadId = strOrNull(formData.get("lead_id"));
  const clientName = strOrNull(formData.get("client_name"));
  const dealTitle = strOrNull(formData.get("deal_title"));
  const dealValue = Number(formData.get("deal_value") ?? 0) || 0;
  if (!leadId || !clientName) return { error: "Lead and client name required" };

  const supabase = await createServerClient();

  const { data: leadRow } = await supabase
    .from("leads")
    .select("id, contact_id, estimated_value, converted_at, contacts:contact_id(company_id)")
    .eq("id", leadId)
    .eq("workspace_id", ctx.workspace.id)
    .maybeSingle();
  if (!leadRow) return { error: "Lead not found" };
  const lead = leadRow as {
    id: string;
    contact_id: string | null;
    estimated_value: number | null;
    converted_at: string | null;
    contacts: { company_id: string | null } | { company_id: string | null }[] | null;
  };
  if (lead.converted_at) return { error: "Lead already converted" };
  const companyId = Array.isArray(lead.contacts)
    ? lead.contacts[0]?.company_id ?? null
    : lead.contacts?.company_id ?? null;

  // 1. Create client.
  const { data: client, error: clientErr } = await supabase
    .from("clients")
    .insert({
      workspace_id: ctx.workspace.id,
      company_id: companyId,
      primary_contact_id: lead.contact_id,
      name: clientName,
      status: "active",
      account_value: lead.estimated_value ?? 0,
      created_by: ctx.user.id,
    })
    .select("id")
    .single();
  if (clientErr) return { error: clientErr.message };
  const clientId = (client as { id: string }).id;

  // 2. Optionally open a deal on the default pipeline's first stage.
  let dealId: string | null = null;
  if (dealTitle) {
    const { data: pipeline } = await supabase
      .from("pipelines")
      .select("id, is_default")
      .eq("workspace_id", ctx.workspace.id)
      .order("is_default", { ascending: false })
      .limit(1)
      .maybeSingle();
    const pipelineId = (pipeline as { id: string } | null)?.id ?? null;
    let stageId: string | null = null;
    if (pipelineId) {
      const { data: stage } = await supabase
        .from("pipeline_stages")
        .select("id")
        .eq("pipeline_id", pipelineId)
        .order("position", { ascending: true })
        .limit(1)
        .maybeSingle();
      stageId = (stage as { id: string } | null)?.id ?? null;
    }
    const { data: deal } = await supabase
      .from("deals")
      .insert({
        workspace_id: ctx.workspace.id,
        pipeline_id: pipelineId,
        stage_id: stageId,
        contact_id: lead.contact_id,
        company_id: companyId,
        title: dealTitle,
        value: dealValue,
        status: "open",
        owner_id: ctx.user.id,
        created_by: ctx.user.id,
      })
      .select("id")
      .single();
    dealId = (deal as { id: string } | null)?.id ?? null;
  }

  // 3. Mark lead converted.
  await supabase
    .from("leads")
    .update({ status: "converted", converted_at: new Date().toISOString() })
    .eq("id", leadId);

  await supabase.from("activity_logs").insert({
    workspace_id: ctx.workspace.id,
    actor_id: ctx.user.id,
    entity_type: "lead",
    entity_id: leadId,
    action: "lead.convert",
    metadata: { client_id: clientId, deal_id: dealId },
  });
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "lead.convert",
    resource: `lead:${leadId}`,
    metadata: { client_id: clientId, deal_id: dealId },
  });

  revalidatePath("/app/leads");
  revalidatePath("/app/clients");
  revalidatePath(`/app/leads/${leadId}`);
  return { ok: true, id: clientId };
}

/**
 * Assign an owner to a lead or deal. `entity` selects the table.
 */
export async function assignOwner(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "records.update");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const entity = strOrNull(formData.get("entity")); // 'lead' | 'deal' | 'referral'
  const id = strOrNull(formData.get("id"));
  const ownerId = strOrNull(formData.get("owner_id"));
  if (!entity || !id) return { error: "Missing entity or id" };
  const table = entity === "lead" ? "leads" : entity === "deal" ? "deals" : "referrals";
  const column = entity === "lead" ? "assigned_to" : "owner_id";

  const supabase = await createServerClient();
  const { error } = await supabase
    .from(table)
    .update({ [column]: ownerId })
    .eq("id", id)
    .eq("workspace_id", ctx.workspace.id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: `${entity}.assign`,
    resource: `${entity}:${id}`,
    metadata: { owner_id: ownerId },
  });
  revalidatePath(`/app/${entity === "lead" ? "leads" : entity === "deal" ? "deals" : "crm/referrals"}`);
  return { ok: true };
}

const MergeSchema = z.object({
  entity: z.enum(["contact", "company"]),
  primary_id: z.string().uuid(),
  duplicate_id: z.string().uuid(),
});

/**
 * Merge a duplicate contact/company into a primary record. Re-points child
 * references (deals, leads via contact, clients) to the primary, then soft-
 * deletes the duplicate. Conservative: it re-points the common FK references
 * and never hard-deletes.
 */
export async function mergeDuplicate(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "records.update");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const parsed = MergeSchema.safeParse({
    entity: formData.get("entity"),
    primary_id: formData.get("primary_id"),
    duplicate_id: formData.get("duplicate_id"),
  });
  if (!parsed.success) return { error: "Invalid merge request" };
  if (parsed.data.primary_id === parsed.data.duplicate_id)
    return { error: "Cannot merge a record into itself" };

  const supabase = await createServerClient();
  const ws = ctx.workspace.id;
  const { entity, primary_id, duplicate_id } = parsed.data;

  if (entity === "contact") {
    await supabase.from("deals").update({ contact_id: primary_id }).eq("contact_id", duplicate_id).eq("workspace_id", ws);
    await supabase.from("leads").update({ contact_id: primary_id }).eq("contact_id", duplicate_id).eq("workspace_id", ws);
    await supabase.from("clients").update({ primary_contact_id: primary_id }).eq("primary_contact_id", duplicate_id).eq("workspace_id", ws);
    await supabase.from("contacts").update({ deleted_at: new Date().toISOString() }).eq("id", duplicate_id).eq("workspace_id", ws);
  } else {
    await supabase.from("contacts").update({ company_id: primary_id }).eq("company_id", duplicate_id).eq("workspace_id", ws);
    await supabase.from("deals").update({ company_id: primary_id }).eq("company_id", duplicate_id).eq("workspace_id", ws);
    await supabase.from("clients").update({ company_id: primary_id }).eq("company_id", duplicate_id).eq("workspace_id", ws);
    await supabase.from("companies").update({ deleted_at: new Date().toISOString() }).eq("id", duplicate_id).eq("workspace_id", ws);
  }

  await recordAudit({
    workspaceId: ws,
    action: `${entity}.merge`,
    resource: `${entity}:${primary_id}`,
    metadata: { merged_from: duplicate_id },
  });
  revalidatePath(`/app/${entity === "contact" ? "contacts" : "companies"}`);
  return { ok: true, id: primary_id };
}
