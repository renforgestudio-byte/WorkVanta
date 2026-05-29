"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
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
function numOrNull(raw: FormDataEntryValue | null): number | null {
  if (raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

const PropertySchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  property_type: z.enum(["residential", "commercial", "multi_family", "land", "mixed_use"]).default("residential"),
  status: z.enum(["active", "listed", "under_contract", "sold", "off_market", "archived"]).default("active"),
  address: z.string().max(300).optional().nullable(),
  city: z.string().max(120).optional().nullable(),
  state: z.string().max(120).optional().nullable(),
  beds: z.number().int().optional().nullable(),
  baths: z.number().optional().nullable(),
  square_feet: z.number().int().optional().nullable(),
  list_price: z.number().optional().nullable(),
});

export async function createProperty(formData: FormData): Promise<void> {
  const ctx = await requireWorkspaceContext();
  assertPermission(ctx.role, "records.create");
  const parsed = PropertySchema.safeParse({
    name: formData.get("name"),
    property_type: formData.get("property_type") || "residential",
    status: formData.get("status") || "active",
    address: strOrNull(formData.get("address")),
    city: strOrNull(formData.get("city")),
    state: strOrNull(formData.get("state")),
    beds: numOrNull(formData.get("beds")),
    baths: numOrNull(formData.get("baths")),
    square_feet: numOrNull(formData.get("square_feet")),
    list_price: numOrNull(formData.get("list_price")),
  });
  if (!parsed.success) return;
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("properties")
    .insert({ ...parsed.data, workspace_id: ctx.workspace.id, created_by: ctx.user.id })
    .select("id")
    .single();
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "property.create",
    resource: `property:${(data as { id: string } | null)?.id ?? ""}`,
    metadata: { name: parsed.data.name },
  });
  revalidatePath("/app/properties");
  redirect("/app/properties");
}

const MaintenanceSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(2000).optional().nullable(),
  priority: z.enum(["low", "normal", "high", "emergency"]).default("normal"),
  property_id: z.string().uuid().optional().nullable(),
});

export async function createMaintenanceRequest(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "records.create");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const parsed = MaintenanceSchema.safeParse({
    title: formData.get("title"),
    description: strOrNull(formData.get("description")),
    priority: formData.get("priority") || "normal",
    property_id: strOrNull(formData.get("property_id")),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid" };
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("maintenance_requests")
    .insert({
      workspace_id: ctx.workspace.id,
      title: parsed.data.title,
      description: parsed.data.description,
      priority: parsed.data.priority,
      property_id: parsed.data.property_id,
      created_by: ctx.user.id,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "maintenance.create",
    resource: `maintenance:${(data as { id: string }).id}`,
  });
  revalidatePath("/app/maintenance");
  return { ok: true, id: (data as { id: string }).id };
}

export async function recordRentPayment(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "records.update");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const id = strOrNull(formData.get("id"));
  if (!id) return { error: "Missing payment id" };
  const supabase = await createServerClient();
  const { error } = await supabase
    .from("rent_payments")
    .update({ status: "paid", paid_date: new Date().toISOString().slice(0, 10) })
    .eq("id", id)
    .eq("workspace_id", ctx.workspace.id);
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "rent.mark_paid",
    resource: `rent_payment:${id}`,
  });
  revalidatePath("/app/rent-collection");
  return { ok: true };
}
