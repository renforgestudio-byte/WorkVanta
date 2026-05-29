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
function num(raw: FormDataEntryValue | null): number {
  const n = Number(raw ?? 0);
  return Number.isFinite(n) ? n : 0;
}

const InvoiceSchema = z.object({
  number: z.string().min(1, "Invoice number is required").max(60),
  status: z.enum(["draft", "sent", "viewed", "partial", "paid", "overdue", "void"]).default("draft"),
  total: z.number().min(0),
  due_date: z.string().optional().nullable(),
});

export async function createInvoice(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "records.create");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const parsed = InvoiceSchema.safeParse({
    number: formData.get("number"),
    status: formData.get("status") || "draft",
    total: num(formData.get("total")),
    due_date: strOrNull(formData.get("due_date")),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid invoice" };
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("invoices")
    .insert({
      workspace_id: ctx.workspace.id,
      number: parsed.data.number,
      status: parsed.data.status,
      subtotal: parsed.data.total,
      total: parsed.data.total,
      due_date: parsed.data.due_date,
      created_by: ctx.user.id,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "invoice.create",
    resource: `invoice:${(data as { id: string }).id}`,
    metadata: { number: parsed.data.number, total: parsed.data.total },
  });
  revalidatePath("/app/finance/invoices");
  return { ok: true, id: (data as { id: string }).id };
}

const ExpenseSchema = z.object({
  category: z.string().max(60).default("general"),
  vendor: z.string().max(160).optional().nullable(),
  description: z.string().max(500).optional().nullable(),
  amount: z.number().min(0),
});

export async function createExpense(formData: FormData): Promise<Result> {
  const ctx = await requireWorkspaceContext();
  try {
    assertPermission(ctx.role, "records.create");
  } catch (e) {
    return { error: (e as Error).message };
  }
  const parsed = ExpenseSchema.safeParse({
    category: formData.get("category") || "general",
    vendor: strOrNull(formData.get("vendor")),
    description: strOrNull(formData.get("description")),
    amount: num(formData.get("amount")),
  });
  if (!parsed.success) return { error: "Invalid expense" };
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("expenses")
    .insert({ workspace_id: ctx.workspace.id, ...parsed.data, submitted_by: ctx.user.id })
    .select("id")
    .single();
  if (error) return { error: error.message };
  await recordAudit({
    workspaceId: ctx.workspace.id,
    action: "expense.create",
    resource: `expense:${(data as { id: string }).id}`,
  });
  revalidatePath("/app/finance/expenses");
  return { ok: true, id: (data as { id: string }).id };
}
