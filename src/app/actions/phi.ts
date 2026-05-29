"use server";

import { createServerClient } from "@/lib/supabase/server";
import { requireWorkspaceContext } from "@/lib/workspace-context";

/**
 * Append a PHI access audit row. Call on every server render of a page that
 * displays Protected Health Information (patient detail, encounter, labs).
 * Never throws — PHI logging must not block care delivery, but failures are
 * rare and the row is append-only.
 *
 * This is a HIPAA "minimum necessary" + access-audit building block. Before a
 * tenant stores real PHI in production, a BAA must be signed (see migration
 * 0022 header) and the `healthcare_module` flag enabled.
 */
export async function recordPhiAccess(input: {
  patientId: string | null;
  entityType: string;
  entityId?: string | null;
  action?: string;
}): Promise<void> {
  try {
    const ctx = await requireWorkspaceContext();
    const supabase = await createServerClient();
    await supabase.from("phi_access_logs").insert({
      workspace_id: ctx.workspace.id,
      actor_id: ctx.user.id,
      patient_id: input.patientId,
      entity_type: input.entityType,
      entity_id: input.entityId ?? null,
      action: input.action ?? "view",
    });
  } catch {
    // swallow — audit logging never blocks PHI display
  }
}
