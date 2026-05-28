"use server";

import { z } from "zod";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

export type SearchEntityType =
  | "lead"
  | "deal"
  | "contact"
  | "company"
  | "client"
  | "task"
  | "sop"
  | "document"
  | "calendar_event";

export interface SearchResultItem {
  type: SearchEntityType;
  id: string;
  title: string;
  subtitle: string | null;
  href: string;
}

const inputSchema = z.object({
  q: z.string().trim().min(1).max(200),
  types: z
    .array(
      z.enum([
        "lead",
        "deal",
        "contact",
        "company",
        "client",
        "task",
        "sop",
        "document",
        "calendar_event",
      ])
    )
    .optional(),
  perTypeLimit: z.number().int().min(1).max(20).default(6),
});

type Result =
  | { ok: true; results: SearchResultItem[] }
  | { error: string; results?: never };

/**
 * Workspace-scoped global search across the most-used entity types.
 * Permission-aware via Supabase RLS — every query runs as the requesting user
 * and is naturally filtered by membership and role.
 */
export async function globalSearch(
  input: z.input<typeof inputSchema>
): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };
  const ctx = await requireWorkspaceContext();

  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid search input." };
  const { q, perTypeLimit } = parsed.data;
  const types = new Set(parsed.data.types ?? [
    "lead",
    "deal",
    "contact",
    "company",
    "client",
    "task",
    "sop",
    "document",
    "calendar_event",
  ]);

  const supabase = await createServerClient();
  const wsId = ctx.workspace.id;
  const like = `%${q}%`;

  // PromiseLike (not Promise) because Supabase's PostgrestFilterBuilder.then()
  // returns a PromiseLike; Promise.allSettled accepts either.
  const queries: PromiseLike<{ data: SearchResultItem[] | null }>[] = [];

  if (types.has("lead")) {
    queries.push(
      supabase
        .from("leads")
        .select("id,source,notes,contacts:contact_id(first_name,last_name,email)")
        .eq("workspace_id", wsId)
        .is("deleted_at", null)
        .or(`notes.ilike.${like},source.ilike.${like}`)
        .limit(perTypeLimit)
        .then((r): { data: SearchResultItem[] | null } => ({
          data: (r.data ?? []).map((row) => {
            const c = Array.isArray(row.contacts) ? row.contacts[0] : row.contacts;
            const name = c
              ? `${c.first_name ?? ""} ${c.last_name ?? ""}`.trim() || c.email
              : "Lead";
            return {
              type: "lead" as const,
              id: row.id as string,
              title: name ?? "Lead",
              subtitle: (row.source as string | null) ?? null,
              href: `/app/leads?focus=${row.id}`,
            };
          }),
        }))
    );
  }

  if (types.has("deal")) {
    queries.push(
      supabase
        .from("deals")
        .select("id,title,value,status")
        .eq("workspace_id", wsId)
        .is("deleted_at", null)
        .ilike("title", like)
        .limit(perTypeLimit)
        .then((r): { data: SearchResultItem[] | null } => ({
          data: (r.data ?? []).map((row) => ({
            type: "deal" as const,
            id: row.id as string,
            title: (row.title as string) ?? "Deal",
            subtitle: row.status as string | null,
            href: `/app/pipeline?focus=${row.id}`,
          })),
        }))
    );
  }

  if (types.has("contact")) {
    queries.push(
      supabase
        .from("contacts")
        .select("id,first_name,last_name,email,phone")
        .eq("workspace_id", wsId)
        .is("deleted_at", null)
        .or(
          `first_name.ilike.${like},last_name.ilike.${like},email.ilike.${like},phone.ilike.${like}`
        )
        .limit(perTypeLimit)
        .then((r): { data: SearchResultItem[] | null } => ({
          data: (r.data ?? []).map((row) => ({
            type: "contact" as const,
            id: row.id as string,
            title:
              `${row.first_name ?? ""} ${row.last_name ?? ""}`.trim() ||
              (row.email as string) ||
              "Contact",
            subtitle: (row.email as string | null) ?? (row.phone as string | null),
            href: `/app/contacts?focus=${row.id}`,
          })),
        }))
    );
  }

  if (types.has("company")) {
    queries.push(
      supabase
        .from("companies")
        .select("id,name,industry,website")
        .eq("workspace_id", wsId)
        .is("deleted_at", null)
        .or(`name.ilike.${like},industry.ilike.${like},website.ilike.${like}`)
        .limit(perTypeLimit)
        .then((r): { data: SearchResultItem[] | null } => ({
          data: (r.data ?? []).map((row) => ({
            type: "company" as const,
            id: row.id as string,
            title: (row.name as string) ?? "Company",
            subtitle: (row.industry as string | null) ?? null,
            href: `/app/companies?focus=${row.id}`,
          })),
        }))
    );
  }

  if (types.has("client")) {
    queries.push(
      supabase
        .from("clients")
        .select("id,name,status,health")
        .eq("workspace_id", wsId)
        .is("deleted_at", null)
        .ilike("name", like)
        .limit(perTypeLimit)
        .then((r): { data: SearchResultItem[] | null } => ({
          data: (r.data ?? []).map((row) => ({
            type: "client" as const,
            id: row.id as string,
            title: (row.name as string) ?? "Client",
            subtitle: (row.status as string | null) ?? null,
            href: `/app/clients?focus=${row.id}`,
          })),
        }))
    );
  }

  if (types.has("task")) {
    queries.push(
      supabase
        .from("tasks")
        .select("id,title,status,priority")
        .eq("workspace_id", wsId)
        .is("deleted_at", null)
        .ilike("title", like)
        .limit(perTypeLimit)
        .then((r): { data: SearchResultItem[] | null } => ({
          data: (r.data ?? []).map((row) => ({
            type: "task" as const,
            id: row.id as string,
            title: (row.title as string) ?? "Task",
            subtitle: `${row.status ?? "—"} · ${row.priority ?? "—"}`,
            href: `/app/tasks?focus=${row.id}`,
          })),
        }))
    );
  }

  if (types.has("sop")) {
    queries.push(
      supabase
        .from("sops")
        .select("id,title,category,status")
        .eq("workspace_id", wsId)
        .is("deleted_at", null)
        .or(`title.ilike.${like},category.ilike.${like}`)
        .limit(perTypeLimit)
        .then((r): { data: SearchResultItem[] | null } => ({
          data: (r.data ?? []).map((row) => ({
            type: "sop" as const,
            id: row.id as string,
            title: (row.title as string) ?? "SOP",
            subtitle: (row.category as string | null) ?? null,
            href: `/app/sops/${row.id}`,
          })),
        }))
    );
  }

  if (types.has("document")) {
    queries.push(
      supabase
        .from("documents")
        .select("id,name,folder,description")
        .eq("workspace_id", wsId)
        .is("deleted_at", null)
        .or(`name.ilike.${like},description.ilike.${like}`)
        .limit(perTypeLimit)
        .then((r): { data: SearchResultItem[] | null } => ({
          data: (r.data ?? []).map((row) => ({
            type: "document" as const,
            id: row.id as string,
            title: (row.name as string) ?? "Document",
            subtitle: (row.folder as string | null) ?? null,
            href: `/app/documents?focus=${row.id}`,
          })),
        }))
    );
  }

  if (types.has("calendar_event")) {
    queries.push(
      supabase
        .from("calendar_events")
        .select("id,title,event_type,start_at")
        .eq("workspace_id", wsId)
        .is("deleted_at", null)
        .ilike("title", like)
        .order("start_at", { ascending: false })
        .limit(perTypeLimit)
        .then((r): { data: SearchResultItem[] | null } => ({
          data: (r.data ?? []).map((row) => ({
            type: "calendar_event" as const,
            id: row.id as string,
            title: (row.title as string) ?? "Event",
            subtitle:
              row.start_at != null
                ? new Date(row.start_at as string).toLocaleString()
                : (row.event_type as string | null),
            href: `/app/calendar?focus=${row.id}`,
          })),
        }))
    );
  }

  const settled = await Promise.allSettled(queries);
  const results: SearchResultItem[] = [];
  for (const s of settled) {
    if (s.status === "fulfilled" && s.value.data) results.push(...s.value.data);
  }
  return { ok: true, results };
}
