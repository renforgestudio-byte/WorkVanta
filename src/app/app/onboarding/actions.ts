"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";

const schema = z.object({
  workspaceName: z.string().min(2).max(80),
  industry: z.enum([
    "real_estate",
    "contractor",
    "local_business",
    "healthcare",
    "other",
  ]),
  fullName: z.string().min(1).max(120),
  businessPhone: z.string().max(40).optional().nullable(),
  website: z.string().max(200).optional().nullable(),
});

function slugify(input: string) {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "workspace"}-${suffix}`;
}

export async function createWorkspaceAction(formData: FormData) {
  if (!supabaseConfigured()) {
    return { error: "Supabase is not configured." };
  }

  const parsed = schema.safeParse({
    workspaceName: formData.get("workspace_name"),
    industry: formData.get("industry"),
    fullName: formData.get("full_name"),
    businessPhone: formData.get("business_phone") || null,
    website: formData.get("website") || null,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createServerClient();
  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();
  if (userErr || !user) {
    return { error: "Not signed in." };
  }

  // Ensure profile exists + name updated
  await supabase
    .from("profiles")
    .upsert(
      {
        id: user.id,
        email: user.email ?? "",
        full_name: parsed.data.fullName,
      },
      { onConflict: "id" }
    );

  const slug = slugify(parsed.data.workspaceName);

  const { data: workspace, error: wsErr } = await supabase
    .from("workspaces")
    .insert({
      name: parsed.data.workspaceName,
      slug,
      industry: parsed.data.industry,
      owner_id: user.id,
    })
    .select("id")
    .single();

  if (wsErr || !workspace) {
    return { error: wsErr?.message ?? "Could not create workspace." };
  }

  await supabase.from("workspace_members").insert({
    workspace_id: workspace.id,
    user_id: user.id,
    role: "owner",
  });

  await supabase.from("business_profiles").insert({
    workspace_id: workspace.id,
    business_name: parsed.data.workspaceName,
    business_phone: parsed.data.businessPhone,
    website: parsed.data.website,
  });

  // Default pipeline
  const { data: pipeline } = await supabase
    .from("pipelines")
    .insert({
      workspace_id: workspace.id,
      name: defaultPipelineFor(parsed.data.industry),
      is_default: true,
    })
    .select("id")
    .single();

  if (pipeline) {
    const stages = defaultStagesFor(parsed.data.industry);
    await supabase.from("pipeline_stages").insert(
      stages.map((s, i) => ({
        pipeline_id: pipeline.id,
        workspace_id: workspace.id,
        name: s.name,
        position: i,
        win_probability: s.probability,
        color: s.color,
      }))
    );
  }

  redirect("/app");
}

function defaultPipelineFor(industry: string) {
  switch (industry) {
    case "real_estate":
      return "Real Estate Pipeline";
    case "contractor":
      return "Contractor Pipeline";
    default:
      return "Sales Pipeline";
  }
}

function defaultStagesFor(industry: string) {
  if (industry === "real_estate") {
    return [
      { name: "New Lead", probability: 10, color: "#94A3B8" },
      { name: "Qualified", probability: 25, color: "#2563EB" },
      { name: "Showing Scheduled", probability: 40, color: "#5B2BFF" },
      { name: "Offer", probability: 65, color: "#F59E0B" },
      { name: "Under Contract", probability: 85, color: "#16C7D9" },
      { name: "Closed", probability: 100, color: "#16A34A" },
    ];
  }
  if (industry === "contractor") {
    return [
      { name: "Field Intake", probability: 10, color: "#94A3B8" },
      { name: "Estimate Sent", probability: 30, color: "#2563EB" },
      { name: "Proposal Review", probability: 50, color: "#5B2BFF" },
      { name: "Contract Signed", probability: 75, color: "#F59E0B" },
      { name: "In Production", probability: 90, color: "#16C7D9" },
      { name: "Completed", probability: 100, color: "#16A34A" },
    ];
  }
  return [
    { name: "New", probability: 10, color: "#94A3B8" },
    { name: "Qualified", probability: 25, color: "#2563EB" },
    { name: "Proposal", probability: 50, color: "#5B2BFF" },
    { name: "Negotiation", probability: 75, color: "#F59E0B" },
    { name: "Won", probability: 100, color: "#16A34A" },
  ];
}
