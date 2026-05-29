import "server-only";
import { createServerClient } from "@/lib/supabase/server";

/**
 * Workspace-scoped service helpers.
 * Every fetch is filtered by workspace_id; RLS provides defense-in-depth.
 */

export async function getDashboardStats(workspaceId: string) {
  const supabase = await createServerClient();
  const [contacts, deals, tasks, openLeads, activities] = await Promise.all([
    supabase
      .from("contacts")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .is("deleted_at", null),
    supabase
      .from("deals")
      .select("value,status", { count: "exact" })
      .eq("workspace_id", workspaceId)
      .is("deleted_at", null),
    supabase
      .from("tasks")
      .select("id,status,due_date", { count: "exact" })
      .eq("workspace_id", workspaceId)
      .is("deleted_at", null),
    supabase
      .from("leads")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .in("status", ["new", "contacted", "qualified"]),
    supabase
      .from("activity_logs")
      .select("id,actor_id,entity_type,entity_id,action,created_at,metadata")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const dealRows = (deals.data ?? []) as { value: number | null; status: string }[];
  const openDealValue = dealRows
    .filter((d) => d.status === "open")
    .reduce((s, d) => s + Number(d.value ?? 0), 0);
  const wonDealValue = dealRows
    .filter((d) => d.status === "won")
    .reduce((s, d) => s + Number(d.value ?? 0), 0);

  const taskRows = (tasks.data ?? []) as {
    id: string;
    status: string;
    due_date: string | null;
  }[];
  const completed = taskRows.filter((t) => t.status === "completed").length;
  const overdue = taskRows.filter(
    (t) =>
      t.status !== "completed" &&
      t.due_date !== null &&
      new Date(t.due_date) < new Date()
  ).length;

  return {
    contacts: contacts.count ?? 0,
    openDeals: dealRows.filter((d) => d.status === "open").length,
    openDealValue,
    wonDealValue,
    tasks: tasks.count ?? 0,
    tasksCompleted: completed,
    tasksOverdue: overdue,
    openLeads: openLeads.count ?? 0,
    recentActivity: activities.data ?? [],
  };
}

export async function listTasks(
  workspaceId: string,
  opts: { assigneeId?: string } = {}
) {
  const supabase = await createServerClient();
  let q = supabase
    .from("tasks")
    .select(
      "id,title,status,priority,project,assignee_id,due_date,created_at,profiles:assignee_id(full_name,avatar_url)"
    )
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null);
  if (opts.assigneeId) q = q.eq("assignee_id", opts.assigneeId);
  const { data } = await q.order("created_at", { ascending: false }).limit(300);
  return data ?? [];
}

export async function listLeads(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("leads")
    .select(
      "id,source,status,score,estimated_value,assigned_to,notes,created_at,contacts:contact_id(first_name,last_name,email,phone)"
    )
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(200);
  return data ?? [];
}

export async function listPipelineWithDeals(workspaceId: string) {
  const supabase = await createServerClient();
  const { data: pipelines } = await supabase
    .from("pipelines")
    .select("id,name,is_default")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: true });
  const def =
    pipelines?.find((p) => p.is_default) ?? pipelines?.[0] ?? null;
  if (!def) return { pipeline: null, stages: [], deals: [] };
  const [{ data: stages }, { data: deals }] = await Promise.all([
    supabase
      .from("pipeline_stages")
      .select("id,name,position,win_probability,color")
      .eq("pipeline_id", def.id)
      .order("position", { ascending: true }),
    supabase
      .from("deals")
      .select("id,title,value,currency,status,stage_id,expected_close_date,owner_id")
      .eq("workspace_id", workspaceId)
      .eq("pipeline_id", def.id)
      .is("deleted_at", null),
  ]);
  return { pipeline: def, stages: stages ?? [], deals: deals ?? [] };
}

export async function listContacts(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("contacts")
    .select(
      "id,first_name,last_name,email,phone,title,source,tags,created_at,companies:company_id(name)"
    )
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(300);
  return data ?? [];
}

export async function listCompanies(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("companies")
    .select("id,name,industry,website,phone,city,state,created_at")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("name", { ascending: true })
    .limit(200);
  return data ?? [];
}

export async function listClients(
  workspaceId: string,
  filter: "all" | "active" | "health" = "all"
) {
  const supabase = await createServerClient();
  let q = supabase
    .from("clients")
    .select(
      "id,name,status,health,account_value,renewal_date,created_at,companies:company_id(name)"
    )
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null);

  if (filter === "active") q = q.eq("status", "active");
  if (filter === "health") q = q.neq("health", "good");

  const { data } = await q
    .order("created_at", { ascending: false })
    .limit(200);
  return data ?? [];
}

export async function listCalendarEvents(workspaceId: string, monthAnchor: Date) {
  const supabase = await createServerClient();
  const start = new Date(
    Date.UTC(monthAnchor.getFullYear(), monthAnchor.getMonth(), 1)
  );
  const end = new Date(
    Date.UTC(monthAnchor.getFullYear(), monthAnchor.getMonth() + 1, 1)
  );
  const { data } = await supabase
    .from("calendar_events")
    .select("id,title,event_type,start_at,end_at,all_day,location,meeting_url")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .gte("start_at", start.toISOString())
    .lt("start_at", end.toISOString())
    .order("start_at", { ascending: true });
  return data ?? [];
}

export async function listMeetings(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("meetings")
    .select("id,title,scheduled_at,duration_minutes,meeting_url,notes")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("scheduled_at", { ascending: false })
    .limit(100);
  return data ?? [];
}

export async function listTimesheetEntries(
  workspaceId: string,
  userId: string,
  from: string,
  to: string
) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("timesheets")
    .select("id,date,hours,billable,project,description,task_id,client_id,approved")
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .gte("date", from)
    .lte("date", to)
    .is("deleted_at", null)
    .order("date", { ascending: true });
  return data ?? [];
}

export async function listTeamTimesheets(
  workspaceId: string,
  from: string,
  to: string
) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("timesheets")
    .select(
      "id,date,hours,billable,project,description,user_id,approved,approved_at,profiles:user_id(id,full_name,avatar_url,email)"
    )
    .eq("workspace_id", workspaceId)
    .gte("date", from)
    .lte("date", to)
    .is("deleted_at", null)
    .order("date", { ascending: true });
  return data ?? [];
}

export async function listTimesheetApprovals(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("timesheets")
    .select(
      "id,date,hours,billable,project,description,user_id,profiles:user_id(id,full_name,avatar_url,email)"
    )
    .eq("workspace_id", workspaceId)
    .eq("approved", false)
    .is("deleted_at", null)
    .order("date", { ascending: false })
    .limit(200);
  return data ?? [];
}

export async function getSopDetail(workspaceId: string, sopId: string) {
  const supabase = await createServerClient();
  const { data: sop } = await supabase
    .from("sops")
    .select(
      "id,title,description,category,status,version,created_at,owner_id,profiles:owner_id(full_name,avatar_url,email)"
    )
    .eq("id", sopId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  if (!sop) return null;
  const { data: steps } = await supabase
    .from("sop_steps")
    .select("id,position,title,description,required,estimated_minutes")
    .eq("sop_id", sopId)
    .order("position", { ascending: true });
  const { data: instances } = await supabase
    .from("sop_instances")
    .select(
      "id,status,started_at,completed_at,assigned_to,profiles:assigned_to(full_name,avatar_url,email)"
    )
    .eq("sop_id", sopId)
    .order("started_at", { ascending: false })
    .limit(20);
  return { sop, steps: steps ?? [], instances: instances ?? [] };
}

export async function getSopInstanceSteps(
  workspaceId: string,
  instanceId: string
) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("sop_instance_steps")
    .select(
      "id,completed,completed_at,step:step_id(id,position,title,description,required)"
    )
    .eq("workspace_id", workspaceId)
    .eq("instance_id", instanceId);
  if (!data) return [];
  type Step = {
    id: string;
    position: number;
    title: string;
    description: string | null;
    required: boolean;
  };
  type Row = {
    id: string;
    completed: boolean;
    completed_at: string | null;
    step: Step | Step[] | null;
  };
  return (data as Row[])
    .map((row) => ({
      id: row.id,
      completed: row.completed,
      completed_at: row.completed_at,
      step: Array.isArray(row.step) ? row.step[0] : row.step,
    }))
    .filter((row): row is { id: string; completed: boolean; completed_at: string | null; step: Step } => row.step !== null)
    .sort((a, b) => (a.step.position ?? 0) - (b.step.position ?? 0));
}

export async function listSops(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("sops")
    .select("id,title,description,category,status,version,created_at")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function listDocuments(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("documents")
    .select(
      "id,name,description,folder,mime_type,size_bytes,storage_path,created_at"
    )
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(200);
  return data ?? [];
}

export async function getBrandProfile(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("brand_profiles")
    .select("*")
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  return data;
}

export async function listBrandAssets(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("brand_assets")
    .select("id,asset_type,name,storage_path,mime_type,primary_logo,created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function listCreativeProjects(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("creative_projects")
    .select("id,name,status,preview_url,created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(60);
  return data ?? [];
}

export async function listCampaigns(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("campaigns")
    .select("id,name,channel,status,scheduled_at,launched_at,metrics,created_at")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function listInboxThreads(workspaceId: string) {
  // Reads from the V8 messaging schema (migration 0013), which superseded the
  // legacy inbox_threads/inbox_messages pair dropped in 0018.
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("message_threads")
    .select(
      "id,channel_type,subject,status,priority,is_read,last_message_at,last_message_preview,unread_count,assigned_to,related_entity_type,related_entity_id"
    )
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("last_message_at", { ascending: false, nullsFirst: false })
    .limit(100);
  return data ?? [];
}

export async function listAutomations(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("automation_rules")
    .select("id,name,trigger_type,enabled,last_run_at,created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function listIntegrationCatalog(workspaceId: string) {
  const supabase = await createServerClient();
  const [{ data: catalog }, { data: connections }] = await Promise.all([
    supabase
      .from("integrations")
      .select("id,provider,name,category,description,logo_url,oauth_required"),
    supabase
      .from("integration_connections")
      .select("integration_id,status,last_sync_at,external_account_label,last_error")
      .eq("workspace_id", workspaceId),
  ]);

  const connByIntegration = new Map(
    (connections ?? []).map((c) => [c.integration_id, c])
  );
  return (catalog ?? []).map((row) => ({
    ...row,
    connection: connByIntegration.get(row.id) ?? null,
  }));
}

export async function getIntegrationDetail(
  workspaceId: string,
  provider: string
) {
  const supabase = await createServerClient();
  const { data: integration } = await supabase
    .from("integrations")
    .select("id,provider,name,category,description,logo_url,oauth_required")
    .eq("provider", provider)
    .maybeSingle();
  if (!integration) return null;
  const { data: connection } = await supabase
    .from("integration_connections")
    .select(
      "status,scopes,metadata,external_account_label,last_sync_at,last_error,connected_at,connected_by"
    )
    .eq("workspace_id", workspaceId)
    .eq("integration_id", integration.id)
    .maybeSingle();
  return { integration, connection };
}

export async function listMetaPageLinks(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("meta_page_links")
    .select("id,page_id,page_name,form_id,last_seen_at,created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getSubscription(workspaceId: string) {
  const supabase = await createServerClient();
  const { data: sub } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  const { data: invoices } = await supabase
    .from("billing_invoices")
    .select("id,number,amount_due,currency,status,issued_at,invoice_pdf")
    .eq("workspace_id", workspaceId)
    .order("issued_at", { ascending: false })
    .limit(12);
  return { subscription: sub, invoices: invoices ?? [] };
}

export async function listPendingInvitations(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("workspace_invitations")
    .select("id,email,role,token,expires_at,created_at")
    .eq("workspace_id", workspaceId)
    .is("accepted_at", null)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getReportsBreakdowns(workspaceId: string) {
  const supabase = await createServerClient();
  const [leadsRes, dealsRes, stagesRes, tsRes] = await Promise.all([
    supabase
      .from("leads")
      .select("source,status,estimated_value")
      .eq("workspace_id", workspaceId)
      .is("deleted_at", null),
    supabase
      .from("deals")
      .select("stage_id,status,value")
      .eq("workspace_id", workspaceId)
      .is("deleted_at", null),
    supabase
      .from("pipeline_stages")
      .select("id,name,position,color")
      .eq("workspace_id", workspaceId)
      .order("position", { ascending: true }),
    supabase
      .from("timesheets")
      .select("date,hours,billable")
      .eq("workspace_id", workspaceId)
      .is("deleted_at", null)
      .gte(
        "date",
        new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
          .toISOString()
          .slice(0, 10)
      ),
  ]);

  type LeadRow = {
    source: string | null;
    status: string;
    estimated_value: number | null;
  };
  type DealRow = {
    stage_id: string | null;
    status: string;
    value: number | null;
  };
  type StageRow = {
    id: string;
    name: string;
    position: number;
    color: string | null;
  };
  type TsRow = { date: string; hours: number; billable: boolean };

  const leads = (leadsRes.data ?? []) as LeadRow[];
  const deals = (dealsRes.data ?? []) as DealRow[];
  const stages = (stagesRes.data ?? []) as StageRow[];
  const timesheets = (tsRes.data ?? []) as TsRow[];

  // 1. Lead source funnel
  const sourceMap = new Map<
    string,
    {
      source: string;
      total: number;
      qualified: number;
      converted: number;
      value: number;
    }
  >();
  for (const l of leads) {
    const key = l.source ?? "Unknown";
    const bucket =
      sourceMap.get(key) ??
      { source: key, total: 0, qualified: 0, converted: 0, value: 0 };
    bucket.total += 1;
    bucket.value += Number(l.estimated_value ?? 0);
    if (l.status === "qualified" || l.status === "converted") bucket.qualified += 1;
    if (l.status === "converted") bucket.converted += 1;
    sourceMap.set(key, bucket);
  }
  const leadSources = Array.from(sourceMap.values()).sort(
    (a, b) => b.total - a.total
  );

  // 2. Pipeline conversion by stage
  const pipelineByStage = stages.map((stage) => {
    const inStage = deals.filter((d) => d.stage_id === stage.id);
    const value = inStage.reduce((s, d) => s + Number(d.value ?? 0), 0);
    const won = inStage.filter((d) => d.status === "won").length;
    return {
      stage_id: stage.id,
      stage: stage.name,
      color: stage.color ?? "#94A3B8",
      count: inStage.length,
      value,
      won,
    };
  });

  // 3. Billability trend — last 12 ISO weeks
  const weekKey = (d: string) => {
    const dt = new Date(d);
    const onejan = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
    const week = Math.ceil(
      ((dt.getTime() - onejan.getTime()) / 86_400_000 +
        onejan.getUTCDay() +
        1) /
        7
    );
    return `${dt.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
  };
  const weekMap = new Map<
    string,
    { week: string; billable: number; non_billable: number; total: number }
  >();
  for (const t of timesheets) {
    const k = weekKey(t.date);
    const b = weekMap.get(k) ?? {
      week: k,
      billable: 0,
      non_billable: 0,
      total: 0,
    };
    b.total += Number(t.hours);
    if (t.billable) b.billable += Number(t.hours);
    else b.non_billable += Number(t.hours);
    weekMap.set(k, b);
  }
  const billabilityTrend = Array.from(weekMap.values())
    .sort((a, b) => a.week.localeCompare(b.week))
    .slice(-12);

  return { leadSources, pipelineByStage, billabilityTrend };
}

export async function getMembers(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("workspace_members")
    .select(
      "id,role,joined_at,profiles:user_id(id,email,full_name,avatar_url)"
    )
    .eq("workspace_id", workspaceId)
    .order("joined_at", { ascending: true });
  return data ?? [];
}

// --- Phase 4: activity, notifications, comments, notes, task detail -------

interface ActorRef {
  full_name: string | null;
  email: string | null;
}
function pickActor(row: ActorRef | ActorRef[] | null): ActorRef | null {
  if (!row) return null;
  return Array.isArray(row) ? row[0] ?? null : row;
}

export async function listActivity(workspaceId: string, limit = 100) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("activity_logs")
    .select(
      "id,action,entity_type,entity_id,created_at,metadata,profiles:actor_id(full_name,email)"
    )
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return ((data ?? []) as Array<{
    id: string;
    action: string;
    entity_type: string;
    entity_id: string | null;
    created_at: string;
    metadata: Record<string, unknown> | null;
    profiles: ActorRef | ActorRef[] | null;
  }>).map((r) => ({
    id: r.id,
    action: r.action,
    entity_type: r.entity_type,
    entity_id: r.entity_id,
    created_at: r.created_at,
    metadata: r.metadata,
    actor_name: pickActor(r.profiles)?.full_name ?? null,
  }));
}

export async function listNotifications(
  userId: string,
  opts: { includeArchived?: boolean; limit?: number } = {}
) {
  const supabase = await createServerClient();
  let q = supabase
    .from("notifications")
    .select("id,title,body,category,priority,link_url,read_at,created_at")
    .eq("recipient_id", userId);
  if (!opts.includeArchived) q = q.is("archived_at", null);
  const { data } = await q
    .order("created_at", { ascending: false })
    .limit(opts.limit ?? 100);
  return data ?? [];
}

export async function listComments(
  workspaceId: string,
  entityType: string,
  entityId: string
) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("comments")
    .select(
      "id,body,created_at,edited_at,created_by,profiles:created_by(full_name)"
    )
    .eq("workspace_id", workspaceId)
    .eq("entity_type", entityType)
    .eq("entity_id", entityId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  return ((data ?? []) as Array<{
    id: string;
    body: string;
    created_at: string;
    edited_at: string | null;
    created_by: string;
    profiles: { full_name: string | null } | { full_name: string | null }[] | null;
  }>).map((r) => ({
    id: r.id,
    body: r.body,
    created_at: r.created_at,
    edited_at: r.edited_at,
    author_id: r.created_by,
    author_name: Array.isArray(r.profiles)
      ? r.profiles[0]?.full_name ?? null
      : r.profiles?.full_name ?? null,
  }));
}

export async function listInternalNotes(
  workspaceId: string,
  entityType: string,
  entityId: string
) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("internal_notes")
    .select(
      "id,body,visibility,created_at,created_by,profiles:created_by(full_name)"
    )
    .eq("workspace_id", workspaceId)
    .eq("entity_type", entityType)
    .eq("entity_id", entityId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  return ((data ?? []) as Array<{
    id: string;
    body: string;
    visibility: "team" | "admin" | "private";
    created_at: string;
    created_by: string;
    profiles: { full_name: string | null } | { full_name: string | null }[] | null;
  }>).map((r) => ({
    id: r.id,
    body: r.body,
    visibility: r.visibility,
    created_at: r.created_at,
    author_id: r.created_by,
    author_name: Array.isArray(r.profiles)
      ? r.profiles[0]?.full_name ?? null
      : r.profiles?.full_name ?? null,
  }));
}

export async function getTaskDetail(workspaceId: string, taskId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("tasks")
    .select(
      "id,title,description,status,priority,project,due_date,created_at,assignee_id,profiles:assignee_id(full_name,avatar_url,email)"
    )
    .eq("id", taskId)
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .maybeSingle();
  return data;
}

export async function listTemplates(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("templates")
    .select(
      "id,kind,name,description,subject,language,status,usage_count,created_at,category_id"
    )
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function listMediaFiles(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("documents")
    .select("id,name,mime_type,size_bytes,storage_path,folder,created_at")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(200);
  return data ?? [];
}

export async function listApprovalRequests(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("approval_requests")
    .select(
      "id,request_type,subject_entity_type,subject_entity_id,title,description,status,priority,due_at,created_at,requested_by,profiles:requested_by(full_name)"
    )
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(200);
  return ((data ?? []) as Array<{
    id: string;
    request_type: string;
    subject_entity_type: string;
    subject_entity_id: string;
    title: string;
    description: string | null;
    status: string;
    priority: string;
    due_at: string | null;
    created_at: string;
    requested_by: string;
    profiles: { full_name: string | null } | { full_name: string | null }[] | null;
  }>).map((r) => ({
    id: r.id,
    request_type: r.request_type,
    subject_entity_type: r.subject_entity_type,
    subject_entity_id: r.subject_entity_id,
    title: r.title,
    description: r.description,
    status: r.status,
    priority: r.priority,
    due_at: r.due_at,
    created_at: r.created_at,
    requester_name: Array.isArray(r.profiles)
      ? r.profiles[0]?.full_name ?? null
      : r.profiles?.full_name ?? null,
  }));
}

export async function listAutomationRuns(workspaceId: string, limit = 100) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("automation_logs")
    .select(
      "id,rule_id,triggered_at,status,error,automation_rules:rule_id(name,trigger_type)"
    )
    .eq("workspace_id", workspaceId)
    .order("triggered_at", { ascending: false })
    .limit(limit);
  return ((data ?? []) as Array<{
    id: string;
    rule_id: string | null;
    triggered_at: string | null;
    status: string;
    error: string | null;
    automation_rules:
      | { name: string | null; trigger_type: string | null }
      | { name: string | null; trigger_type: string | null }[]
      | null;
  }>).map((r) => {
    const rule = Array.isArray(r.automation_rules)
      ? r.automation_rules[0]
      : r.automation_rules;
    return {
      id: r.id,
      rule_name: rule?.name ?? "Deleted rule",
      trigger_type: rule?.trigger_type ?? null,
      triggered_at: r.triggered_at,
      status: r.status,
      error: r.error,
    };
  });
}

export async function listForms(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("forms")
    .select("id,name,slug,description,status,visibility,created_at")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getFormDetail(workspaceId: string, formId: string) {
  const supabase = await createServerClient();
  const { data: form } = await supabase
    .from("forms")
    .select(
      "id,name,slug,description,status,visibility,success_message,redirect_url,created_at"
    )
    .eq("id", formId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  if (!form) return null;
  const { data: fields } = await supabase
    .from("form_fields")
    .select(
      "id,position,key,label,help_text,field_type,required,options_json,default_value"
    )
    .eq("form_id", formId)
    .order("position", { ascending: true });
  const { data: submissions } = await supabase
    .from("form_submissions")
    .select("id,submitter_email,submitter_name,status,created_at")
    .eq("form_id", formId)
    .order("created_at", { ascending: false })
    .limit(50);
  return { form, fields: fields ?? [], submissions: submissions ?? [] };
}

export async function listWorkspaceAuditLogs(workspaceId: string, limit = 100) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("audit_logs")
    .select(
      "id,action,resource,created_at,metadata,actor_id,profiles:actor_id(full_name,email)"
    )
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return ((data ?? []) as Array<{
    id: string;
    action: string;
    resource: string | null;
    created_at: string;
    metadata: Record<string, unknown> | null;
    profiles: { full_name: string | null; email: string | null } | { full_name: string | null; email: string | null }[] | null;
  }>).map((r) => ({
    id: r.id,
    action: r.action,
    resource: r.resource,
    created_at: r.created_at,
    metadata: r.metadata,
    actor_name: Array.isArray(r.profiles)
      ? r.profiles[0]?.full_name ?? r.profiles[0]?.email ?? null
      : r.profiles?.full_name ?? r.profiles?.email ?? null,
  }));
}

export async function getNotificationCounts(userId: string) {
  const supabase = await createServerClient();
  const [unread, total] = await Promise.all([
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient_id", userId)
      .is("read_at", null)
      .is("archived_at", null),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient_id", userId)
      .is("archived_at", null),
  ]);
  return { unread: unread.count ?? 0, total: total.count ?? 0 };
}

// --- Phase 5: CRM detail fetchers, activities, referrals, deals -----------

export async function listCrmActivities(
  workspaceId: string,
  entityType?: string,
  entityId?: string,
  limit = 100
) {
  const supabase = await createServerClient();
  let q = supabase
    .from("crm_activities")
    .select(
      "id,entity_type,entity_id,activity_type,subject,body,outcome,occurred_at,duration_minutes,created_by,profiles:created_by(full_name)"
    )
    .eq("workspace_id", workspaceId);
  if (entityType) q = q.eq("entity_type", entityType);
  if (entityId) q = q.eq("entity_id", entityId);
  const { data } = await q.order("occurred_at", { ascending: false }).limit(limit);
  return ((data ?? []) as Array<{
    id: string;
    entity_type: string;
    entity_id: string;
    activity_type: string;
    subject: string;
    body: string | null;
    outcome: string | null;
    occurred_at: string;
    duration_minutes: number | null;
    created_by: string | null;
    profiles: { full_name: string | null } | { full_name: string | null }[] | null;
  }>).map((r) => ({
    ...r,
    actor_name: Array.isArray(r.profiles)
      ? r.profiles[0]?.full_name ?? null
      : r.profiles?.full_name ?? null,
  }));
}

export async function listDeals(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("deals")
    .select(
      "id,title,value,currency,status,expected_close_date,created_at,stage_id,owner_id,pipeline_stages:stage_id(name,color),profiles:owner_id(full_name)"
    )
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(300);
  return ((data ?? []) as Array<{
    id: string;
    title: string;
    value: number | null;
    currency: string | null;
    status: string;
    expected_close_date: string | null;
    created_at: string;
    stage_id: string | null;
    owner_id: string | null;
    pipeline_stages: { name: string | null; color: string | null } | { name: string | null; color: string | null }[] | null;
    profiles: { full_name: string | null } | { full_name: string | null }[] | null;
  }>).map((r) => {
    const stage = Array.isArray(r.pipeline_stages) ? r.pipeline_stages[0] : r.pipeline_stages;
    const owner = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
    return {
      id: r.id,
      title: r.title,
      value: r.value,
      currency: r.currency,
      status: r.status,
      expected_close_date: r.expected_close_date,
      created_at: r.created_at,
      stage_name: stage?.name ?? null,
      stage_color: stage?.color ?? null,
      owner_name: owner?.full_name ?? null,
    };
  });
}

export async function listReferrals(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("referrals")
    .select(
      "id,referrer_name,referred_name,referred_email,referred_phone,status,reward_status,reward_amount,notes,created_at"
    )
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(200);
  return data ?? [];
}

async function getCrmRecord(
  workspaceId: string,
  table: string,
  id: string,
  columns: string
) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from(table)
    .select(columns)
    .eq("id", id)
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .maybeSingle();
  return data;
}

export async function getLeadDetail(workspaceId: string, id: string) {
  return getCrmRecord(
    workspaceId,
    "leads",
    id,
    "id,source,status,score,estimated_value,notes,converted_at,assigned_to,created_at,contact_id,contacts:contact_id(id,first_name,last_name,email,phone),profiles:assigned_to(full_name)"
  );
}
export async function getDealDetail(workspaceId: string, id: string) {
  return getCrmRecord(
    workspaceId,
    "deals",
    id,
    "id,title,value,currency,status,expected_close_date,notes,created_at,stage_id,owner_id,contact_id,company_id,pipeline_stages:stage_id(name,color),companies:company_id(name),contacts:contact_id(first_name,last_name),profiles:owner_id(full_name)"
  );
}
export async function getContactDetail(workspaceId: string, id: string) {
  return getCrmRecord(
    workspaceId,
    "contacts",
    id,
    "id,first_name,last_name,email,phone,title,source,tags,notes,created_at,company_id,companies:company_id(id,name)"
  );
}
export async function getCompanyDetail(workspaceId: string, id: string) {
  return getCrmRecord(
    workspaceId,
    "companies",
    id,
    "id,name,industry,website,phone,email,address,city,state,country,size,notes,created_at"
  );
}
export async function getClientDetail(workspaceId: string, id: string) {
  return getCrmRecord(
    workspaceId,
    "clients",
    id,
    "id,name,status,health,account_value,renewal_date,notes,created_at,company_id,primary_contact_id,companies:company_id(name),contacts:primary_contact_id(first_name,last_name,email)"
  );
}
