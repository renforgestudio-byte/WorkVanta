import "server-only";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";

interface AuditEntry {
  /** Pass `null` for platform-scoped actions (e.g. Super Admin edits). */
  workspaceId: string | null;
  action: string;
  /** Free-form resource identifier, e.g. "lead:123" or "integration:google". */
  resource?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Write a row to `audit_logs` via the `log_audit` SQL helper. Safe to call
 * from server actions; the helper is security-definer and captures the
 * authenticated user via `auth.uid()`.
 *
 * Failure mode: never throws. Audit logging must never block the primary
 * mutation — errors are silently dropped (we can revisit with a structured
 * log/sink in Phase 8).
 */
export async function recordAudit(entry: AuditEntry): Promise<void> {
  if (!supabaseConfigured()) return;
  try {
    const supabase = await createServerClient();
    await supabase.rpc("log_audit", {
      p_workspace_id: entry.workspaceId ?? (null as never),
      p_action: entry.action,
      p_resource: entry.resource ?? (null as never),
      p_metadata: (entry.metadata ?? {}) as never,
    });
  } catch {
    // Intentionally swallowed — audit failures shouldn't break the user flow.
  }
}
