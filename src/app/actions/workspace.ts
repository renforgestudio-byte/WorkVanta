"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import { setActiveWorkspaceCookie } from "@/lib/workspace-context";

type Result = { error?: string; ok?: true };

export async function switchWorkspaceAction(
  payload: { workspace_id: string }
): Promise<Result> {
  if (!supabaseConfigured()) return { error: "Supabase not configured." };

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in." };

  // Verify the user is a member of the workspace
  const { data: membership } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .eq("workspace_id", payload.workspace_id)
    .maybeSingle();

  if (!membership) {
    return { error: "You are not a member of that workspace." };
  }

  await setActiveWorkspaceCookie(payload.workspace_id);

  revalidatePath("/app");
  redirect("/app");
}
