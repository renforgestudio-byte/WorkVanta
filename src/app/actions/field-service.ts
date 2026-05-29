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
function numOrNull(raw: FormDataEntryValue | null): number | null {
  if (raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

const ProjectSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  status: z.enum(["planning", "active", "on_hold", "completed", "cancelled"]).default("planning"),
  budget: z.number().optional().nullable(),
  due_date: z.string().optional().nullable(),
});

export async function createProject(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "records.create");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const parsed = ProjectSchema.safeParse({
    name: formData.get("name"),
    status: formData.get("status") || "planning",
    budget: numOrNull(formData.get("budget")),
    due_date: strOrNull(formData.get("due_date")),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid" };
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("projects")
    .insert({ workspace_id: ctx.workspace.id, ...parsed.data, created_by: ctx.user.id })
    .select("id")
    .single();
  if (error) return { error: error.message };
  await recordAudit({ workspaceId: ctx.workspace.id, action: "project.create", resource: `project:${(data as { id: string }).id}` });
  revalidatePath("/app/field-service/projects");
  return { ok: true, id: (data as { id: string }).id };
}

const WorkOrderSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(2000).optional().nullable(),
  priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
  status: z.enum(["open", "scheduled", "in_progress", "completed", "cancelled"]).default("open"),
});

export async function createWorkOrder(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "records.create");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const parsed = WorkOrderSchema.safeParse({
    title: formData.get("title"),
    description: strOrNull(formData.get("description")),
    priority: formData.get("priority") || "normal",
    status: formData.get("status") || "open",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid" };
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("work_orders")
    .insert({ workspace_id: ctx.workspace.id, ...parsed.data, created_by: ctx.user.id })
    .select("id")
    .single();
  if (error) return { error: error.message };
  await recordAudit({ workspaceId: ctx.workspace.id, action: "work_order.create", resource: `work_order:${(data as { id: string }).id}` });
  revalidatePath("/app/field-service/work-orders");
  return { ok: true, id: (data as { id: string }).id };
}

const VendorSchema = z.object({
  name: z.string().min(1, "Name is required").max(160),
  trade: z.string().max(120).optional().nullable(),
  email: z.string().email().optional().or(z.literal("")).nullable(),
  phone: z.string().max(40).optional().nullable(),
});

export async function createVendor(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "records.create");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const parsed = VendorSchema.safeParse({
    name: formData.get("name"),
    trade: strOrNull(formData.get("trade")),
    email: strOrNull(formData.get("email")),
    phone: strOrNull(formData.get("phone")),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid" };
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("vendors")
    .insert({ workspace_id: ctx.workspace.id, ...parsed.data, created_by: ctx.user.id })
    .select("id")
    .single();
  if (error) return { error: error.message };
  await recordAudit({ workspaceId: ctx.workspace.id, action: "vendor.create", resource: `vendor:${(data as { id: string }).id}` });
  revalidatePath("/app/field-service/vendors");
  return { ok: true, id: (data as { id: string }).id };
}
