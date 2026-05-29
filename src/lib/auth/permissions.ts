import "server-only";
import { redirect } from "next/navigation";
import type { WorkspaceRole } from "@/lib/supabase/types";
import {
  requireWorkspaceContext,
  type WorkspaceContext,
} from "@/lib/workspace-context";

export type PermissionKey =
  | "workspace.update"
  | "workspace.delete"
  | "members.invite"
  | "members.update_role"
  | "members.remove"
  | "billing.read"
  | "billing.manage"
  | "integrations.connect"
  | "integrations.disconnect"
  | "records.create"
  | "records.update"
  | "records.delete"
  | "records.import"
  | "records.export"
  | "automations.manage"
  | "audit.read";

// Mirrors the seed in migration 0011_rbac_notifications.sql. Kept in sync so
// server actions can authorize without an extra DB roundtrip. If you edit the
// seed, edit this map too — the QA test in Phase 8 will assert equality.
const ROLE_PERMISSIONS: Record<WorkspaceRole, ReadonlySet<PermissionKey>> = {
  owner: new Set<PermissionKey>([
    "workspace.update",
    "workspace.delete",
    "members.invite",
    "members.update_role",
    "members.remove",
    "billing.read",
    "billing.manage",
    "integrations.connect",
    "integrations.disconnect",
    "records.create",
    "records.update",
    "records.delete",
    "records.import",
    "records.export",
    "automations.manage",
    "audit.read",
  ]),
  admin: new Set<PermissionKey>([
    "workspace.update",
    "members.invite",
    "members.update_role",
    "members.remove",
    "billing.read",
    "billing.manage",
    "integrations.connect",
    "integrations.disconnect",
    "records.create",
    "records.update",
    "records.delete",
    "records.import",
    "records.export",
    "automations.manage",
    "audit.read",
  ]),
  manager: new Set<PermissionKey>([
    "members.invite",
    "members.update_role",
    "integrations.connect",
    "integrations.disconnect",
    "records.create",
    "records.update",
    "records.delete",
    "records.import",
    "records.export",
    "automations.manage",
    "audit.read",
    "billing.read",
  ]),
  member: new Set<PermissionKey>([
    "records.create",
    "records.update",
    "records.export",
    "automations.manage",
  ]),
  viewer: new Set<PermissionKey>(),
};

export class PermissionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PermissionError";
  }
}

export function hasPermission(role: WorkspaceRole, key: PermissionKey): boolean {
  return ROLE_PERMISSIONS[role]?.has(key) ?? false;
}

/**
 * Throws PermissionError if the role lacks the permission.
 * Use inside server actions after `requireWorkspaceContext()`.
 */
export function assertPermission(role: WorkspaceRole, key: PermissionKey): void {
  if (!hasPermission(role, key)) {
    throw new PermissionError(`Missing permission: ${key} (role=${role})`);
  }
}

/**
 * SSR page guard for routes that require a specific permission.
 * Resolves to the workspace context on success; redirects on failure.
 */
export async function requirePermission(
  key: PermissionKey
): Promise<WorkspaceContext> {
  const ctx = await requireWorkspaceContext();
  if (!hasPermission(ctx.role, key)) {
    redirect(`/app/no-access?perm=${encodeURIComponent(key)}`);
  }
  return ctx;
}
