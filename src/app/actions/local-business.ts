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

const BookingSchema = z.object({
  customer_name: z.string().max(160).optional().nullable(),
  customer_email: z.string().email().optional().or(z.literal("")).nullable(),
  service_name: z.string().min(1, "Service is required").max(160),
  scheduled_at: z.string().min(1, "Date/time is required"),
  status: z.enum(["requested", "confirmed", "completed", "cancelled", "no_show"]).default("requested"),
});

export async function createBooking(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "records.create");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const at = strOrNull(formData.get("scheduled_at"));
  const parsed = BookingSchema.safeParse({
    customer_name: strOrNull(formData.get("customer_name")),
    customer_email: strOrNull(formData.get("customer_email")),
    service_name: formData.get("service_name"),
    scheduled_at: at ?? "",
    status: formData.get("status") || "requested",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid" };
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("bookings")
    .insert({
      workspace_id: ctx.workspace.id,
      customer_name: parsed.data.customer_name,
      customer_email: parsed.data.customer_email,
      service_name: parsed.data.service_name,
      scheduled_at: new Date(parsed.data.scheduled_at).toISOString(),
      status: parsed.data.status,
      created_by: ctx.user.id,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };
  await recordAudit({ workspaceId: ctx.workspace.id, action: "booking.create", resource: `booking:${(data as { id: string }).id}` });
  revalidatePath("/app/local-business/bookings");
  return { ok: true, id: (data as { id: string }).id };
}

const ServiceRequestSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(2000).optional().nullable(),
  priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
});

export async function createServiceRequest(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "records.create");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const parsed = ServiceRequestSchema.safeParse({
    title: formData.get("title"),
    description: strOrNull(formData.get("description")),
    priority: formData.get("priority") || "normal",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid" };
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("service_requests")
    .insert({ workspace_id: ctx.workspace.id, ...parsed.data, created_by: ctx.user.id })
    .select("id")
    .single();
  if (error) return { error: error.message };
  await recordAudit({ workspaceId: ctx.workspace.id, action: "service_request.create", resource: `service_request:${(data as { id: string }).id}` });
  revalidatePath("/app/local-business/service-requests");
  return { ok: true, id: (data as { id: string }).id };
}
