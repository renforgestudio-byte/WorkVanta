import "server-only";
import { createServerClient } from "@/lib/supabase/server";

/**
 * Workspace-scoped service helpers.
 * Every fetch is filtered by workspace_id; RLS provides defense-in-depth.
 */

export async function getDashboardStats(workspaceId: string) {
  const supabase = await createServerClient();

  const [
    contacts,
    deals,
    tasks,
    leads,
    meetings,
    activities,
    clients,
    sopInstances,
    brandProfile,
    brandAssets,
    integrations,
    integrationConnections,
    integrationAccounts,
    pipelines,
    campaigns,
  ] = await Promise.all([
    supabase
      .from("contacts")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .is("deleted_at", null),
    supabase
      .from("deals")
      .select("id,title,value,status,stage_id,expected_close_date", {
        count: "exact",
      })
      .eq("workspace_id", workspaceId)
      .is("deleted_at", null),
    supabase
      .from("tasks")
      .select(
        "id,title,status,priority,project,due_date,created_at,profiles:assignee_id(full_name,email,avatar_url),clients:related_client_id(name)",
        { count: "exact" }
      )
      .eq("workspace_id", workspaceId)
      .is("deleted_at", null),
    supabase
      .from("leads")
      .select(
        "id,source,status,score,estimated_value,created_at,contacts:contact_id(first_name,last_name,email,phone)"
      )
      .eq("workspace_id", workspaceId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("meetings")
      .select("id,title,scheduled_at,duration_minutes,meeting_url")
      .eq("workspace_id", workspaceId)
      .is("deleted_at", null)
      .gte("scheduled_at", new Date().toISOString())
      .order("scheduled_at", { ascending: true })
      .limit(12),
    supabase
      .from("activity_logs")
      .select(
        "id,actor_id,entity_type,entity_id,action,created_at,metadata,profiles:actor_id(full_name,email,avatar_url)"
      )
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("clients")
      .select(
        "id,name,status,health,account_value,renewal_date,created_at,companies:company_id(name),contacts:primary_contact_id(first_name,last_name,email,phone,title)"
      )
      .eq("workspace_id", workspaceId)
      .is("deleted_at", null)
      .order("account_value", { ascending: false })
      .limit(12),
    supabase
      .from("sop_instances")
      .select(
        "id,status,completed_at,sops:sop_id(title,category),sop_instance_steps(completed)"
      )
      .eq("workspace_id", workspaceId),
    supabase
      .from("brand_profiles")
      .select(
        "brand_name,tagline,voice,tone,primary_color,secondary_color,accent_color,primary_font,secondary_font,last_scanned_at"
      )
      .eq("workspace_id", workspaceId)
      .maybeSingle(),
    supabase
      .from("brand_assets")
      .select("id,asset_type,primary_logo")
      .eq("workspace_id", workspaceId)
      .limit(60),
    supabase
      .from("integrations")
      .select("id,provider,name,category,description,logo_url,oauth_required,status")
      .order("name", { ascending: true }),
    supabase
      .from("integration_connections")
      .select(
        "id,integration_id,status,external_account_label,last_sync_at,last_error,connected_at"
      )
      .eq("workspace_id", workspaceId),
    supabase
      .from("integration_accounts")
      .select(
        "id,provider,external_account_label,external_account_email,status,last_synced_at,last_error"
      )
      .eq("workspace_id", workspaceId),
    supabase
      .from("pipelines")
      .select("id,name,is_default")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: true }),
    supabase
      .from("campaigns")
      .select("id,name,status,metrics,launched_at,scheduled_at")
      .eq("workspace_id", workspaceId)
      .is("deleted_at", null)
      .limit(80),
  ]);

  const pipeline = pipelines.data?.find((p) => p.is_default) ?? pipelines.data?.[0];
  const { data: stages } = pipeline
    ? await supabase
        .from("pipeline_stages")
        .select("id,name,position,win_probability,color")
        .eq("pipeline_id", pipeline.id)
        .order("position", { ascending: true })
    : { data: [] };

  const dealRows = (deals.data ?? []) as {
    id: string;
    title: string;
    value: number | string | null;
    status: string;
    stage_id: string | null;
    expected_close_date: string | null;
  }[];
  const openDealValue = dealRows
    .filter((d) => d.status === "open")
    .reduce((s, d) => s + Number(d.value ?? 0), 0);
  const wonDealValue = dealRows
    .filter((d) => d.status === "won")
    .reduce((s, d) => s + Number(d.value ?? 0), 0);

  const taskRows = (tasks.data ?? []) as {
    id: string;
    title: string;
    status: string;
    priority: string;
    project: string | null;
    due_date: string | null;
    created_at: string;
    profiles:
      | { full_name: string | null; email: string | null; avatar_url: string | null }
      | { full_name: string | null; email: string | null; avatar_url: string | null }[]
      | null;
    clients: { name: string | null } | { name: string | null }[] | null;
  }[];
  const completed = taskRows.filter((t) => t.status === "completed").length;
  const overdue = taskRows.filter(
    (t) =>
      t.status !== "completed" &&
      t.due_date !== null &&
      new Date(t.due_date) < new Date()
  ).length;

  const leadRows = (leads.data ?? []) as {
    id: string;
    source: string | null;
    status: string;
    score: number | null;
    estimated_value: number | string | null;
    created_at: string;
    contacts:
      | {
          first_name: string | null;
          last_name: string | null;
          email: string | null;
          phone: string | null;
        }
      | {
          first_name: string | null;
          last_name: string | null;
          email: string | null;
          phone: string | null;
        }[]
      | null;
  }[];
  const openLeadRows = leadRows.filter((l) =>
    ["new", "contacted", "qualified"].includes(l.status)
  );
  const pipelineTotal = Math.max(openDealValue, 0);
  const stageRows = (stages ?? []) as {
    id: string;
    name: string;
    color: string | null;
    position: number;
    win_probability: number | null;
  }[];
  const pipelineByStage = stageRows
    .map((stage, index) => {
      const stageDeals = dealRows.filter(
        (deal) => deal.status === "open" && deal.stage_id === stage.id
      );
      const value = stageDeals.reduce(
        (sum, deal) => sum + Number(deal.value ?? 0),
        0
      );
      return {
        id: stage.id,
        name: stage.name,
        value,
        dealCount: stageDeals.length,
        winProbability: stage.win_probability ?? 0,
        color: stage.color ?? PIPELINE_COLORS[index % PIPELINE_COLORS.length],
        percent: pipelineTotal > 0 ? Math.round((value / pipelineTotal) * 100) : 0,
      };
    })
    .filter((stage) => stage.value > 0 || stage.dealCount > 0);

  const clientRows = (clients.data ?? []) as {
    id: string;
    name: string;
    status: string | null;
    health: string | null;
    account_value: number | string | null;
    renewal_date: string | null;
    created_at: string;
    companies: { name: string | null } | { name: string | null }[] | null;
    contacts:
      | {
          first_name: string | null;
          last_name: string | null;
          email: string | null;
          phone: string | null;
          title: string | null;
        }
      | {
          first_name: string | null;
          last_name: string | null;
          email: string | null;
          phone: string | null;
          title: string | null;
        }[]
      | null;
  }[];
  const activeClients = clientRows.filter((client) => client.status === "active");
  const clientValue = clientRows.reduce(
    (sum, client) => sum + Number(client.account_value ?? 0),
    0
  );
  const featuredClient = clientRows[0] ?? null;

  const sopRows = (sopInstances.data ?? []) as {
    id: string;
    status: string;
    completed_at: string | null;
    sops: { title: string | null; category: string | null } | { title: string | null; category: string | null }[] | null;
    sop_instance_steps: { completed: boolean | null }[] | null;
  }[];
  const completedSops = sopRows.filter(
    (row) => row.completed_at || row.status === "completed"
  ).length;
  const sopCompletion =
    sopRows.length > 0 ? Math.round((completedSops / sopRows.length) * 100) : 0;
  const sopProgress = sopRows.slice(0, 5).map((row) => {
    const steps = row.sop_instance_steps ?? [];
    const completedSteps = steps.filter((step) => step.completed).length;
    const progress =
      steps.length > 0
        ? Math.round((completedSteps / steps.length) * 100)
        : row.completed_at || row.status === "completed"
          ? 100
          : 0;
    const sop = pickOne(row.sops);
    return {
      id: row.id,
      title: sop?.title ?? "Untitled SOP",
      category: sop?.category ?? "Operations",
      progress,
      status: row.status,
    };
  });

  const connectionRows = (integrationConnections.data ?? []) as {
    id: string;
    integration_id: string;
    status: string;
    external_account_label: string | null;
    last_sync_at: string | null;
    last_error: string | null;
    connected_at: string | null;
  }[];
  const accountRows = (integrationAccounts.data ?? []) as {
    id: string;
    provider: string;
    external_account_label: string | null;
    external_account_email: string | null;
    status: string;
    last_synced_at: string | null;
    last_error: string | null;
  }[];
  const integrationsHealth = ((integrations.data ?? []) as {
    id: string;
    provider: string;
    name: string;
    category: string;
    description: string | null;
    logo_url: string | null;
    status: string;
  }[])
    .map((integration) => {
      const connection = connectionRows.find(
        (row) => row.integration_id === integration.id
      );
      const accounts = accountRows.filter(
        (row) => row.provider === integration.provider
      );
      const accountCount = accounts.length;
      const status = connection?.status ?? integration.status ?? "not_connected";
      return {
        ...integration,
        status,
        accountCount,
        externalAccount:
          connection?.external_account_label ??
          accounts[0]?.external_account_label ??
          accounts[0]?.external_account_email ??
          null,
        lastSyncAt:
          connection?.last_sync_at ??
          accounts.find((account) => account.last_synced_at)?.last_synced_at ??
          null,
        lastError:
          connection?.last_error ??
          accounts.find((account) => account.last_error)?.last_error ??
          null,
      };
    })
    .sort((a, b) => Number(b.status === "connected") - Number(a.status === "connected"))
    .slice(0, 6);
  const connectedIntegrations = integrationsHealth.filter(
    (integration) => integration.status === "connected"
  ).length;

  const meetingsRows = (meetings.data ?? []) as {
    id: string;
    title: string;
    scheduled_at: string;
    duration_minutes: number | null;
    meeting_url: string | null;
  }[];
  const upcomingDeadlines = [
    ...taskRows
      .filter((task) => task.status !== "completed" && task.due_date)
      .map((task) => ({
        id: task.id,
        type: "task" as const,
        title: task.title,
        subtitle: task.project ?? pickOne(task.clients)?.name ?? "Task",
        date: task.due_date!,
        priority: task.priority,
        href: `/app/tasks?focus=${task.id}`,
      })),
    ...meetingsRows.map((meeting) => ({
      id: meeting.id,
      type: "meeting" as const,
      title: meeting.title,
      subtitle: `${meeting.duration_minutes ?? 30} min meeting`,
      date: meeting.scheduled_at,
      priority: "medium",
      href: "/app/meetings",
    })),
  ]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 6);

  const todayPriorities = taskRows
    .filter((task) => task.status !== "completed")
    .sort((a, b) => {
      const priorityDelta =
        priorityRank(b.priority) - priorityRank(a.priority);
      if (priorityDelta !== 0) return priorityDelta;
      return (
        new Date(a.due_date ?? a.created_at).getTime() -
        new Date(b.due_date ?? b.created_at).getTime()
      );
    })
    .slice(0, 5)
    .map((task) => ({
      ...task,
      assignee: pickOne(task.profiles),
      client: pickOne(task.clients),
    }));

  const brand = brandProfile.data as
    | {
        brand_name: string | null;
        tagline: string | null;
        voice: string | null;
        tone: string | null;
        primary_color: string | null;
        secondary_color: string | null;
        accent_color: string | null;
        primary_font: string | null;
        secondary_font: string | null;
        last_scanned_at: string | null;
      }
    | null;
  const assetRows = (brandAssets.data ?? []) as {
    id: string;
    asset_type: string;
    primary_logo: boolean | null;
  }[];
  const brandReadinessItems = [
    { label: "Brand profile", complete: Boolean(brand?.brand_name) },
    { label: "Logo uploaded", complete: assetRows.some((asset) => asset.primary_logo) },
    {
      label: "Brand colors",
      complete: Boolean(brand?.primary_color || brand?.secondary_color),
    },
    { label: "Typography", complete: Boolean(brand?.primary_font) },
    { label: "Voice and tone", complete: Boolean(brand?.voice || brand?.tone) },
    { label: "Connected apps", complete: connectedIntegrations > 0 },
  ];
  const brandReadiness = Math.round(
    (brandReadinessItems.filter((item) => item.complete).length /
      brandReadinessItems.length) *
      100
  );
  const campaignRows = (campaigns.data ?? []) as {
    id: string;
    name: string;
    status: string | null;
    metrics: Record<string, unknown> | null;
    launched_at: string | null;
    scheduled_at: string | null;
  }[];
  const campaignValue = campaignRows.reduce(
    (sum, campaign) => sum + extractCampaignValue(campaign.metrics),
    0
  );
  const activeCampaigns = campaignRows.filter((campaign) =>
    ["scheduled", "running", "active", "launched"].includes(campaign.status ?? "")
  ).length;

  // 30-day period comparison — computed from already-fetched rows, no extra DB calls
  const now = Date.now();
  const ms30 = 30 * 24 * 60 * 60 * 1000;
  const p1Start = now - ms30;
  const p2Start = now - 2 * ms30;

  const inPeriod = (ts: string, from: number, to: number) => {
    const t = new Date(ts).getTime();
    return t >= from && t < to;
  };

  const leadsP1 = leadRows.filter((l) => inPeriod(l.created_at, p1Start, now)).length;
  const leadsP2 = leadRows.filter((l) => inPeriod(l.created_at, p2Start, p1Start)).length;
  const tasksP1 = taskRows.filter((t) => inPeriod(t.created_at, p1Start, now)).length;
  const tasksP2 = taskRows.filter((t) => inPeriod(t.created_at, p2Start, p1Start)).length;
  const campaignsP1 = campaignRows.filter((c) =>
    c.launched_at ? inPeriod(c.launched_at, p1Start, now) : false
  ).length;
  const campaignsP2 = campaignRows.filter((c) =>
    c.launched_at ? inPeriod(c.launched_at, p2Start, p1Start) : false
  ).length;

  const periodDelta = (curr: number, prev: number): number | null => {
    if (prev === 0) return curr > 0 ? 100 : null;
    return Math.round(((curr - prev) / prev) * 100);
  };

  const deltas = {
    leads: periodDelta(leadsP1, leadsP2),
    tasks: periodDelta(tasksP1, tasksP2),
    campaigns: periodDelta(campaignsP1, campaignsP2),
  };

  return {
    contacts: contacts.count ?? 0,
    openDeals: dealRows.filter((d) => d.status === "open").length,
    openDealValue,
    wonDealValue,
    tasks: tasks.count ?? 0,
    tasksCompleted: completed,
    tasksOverdue: overdue,
    openLeads: openLeadRows.length,
    leadValue: openLeadRows.reduce(
      (sum, lead) => sum + Number(lead.estimated_value ?? 0),
      0
    ),
    upcomingMeetings: meetingsRows.length,
    sopCompletion,
    sopProgress,
    pipelineByStage,
    recentActivity: activities.data ?? [],
    todayPriorities,
    upcomingDeadlines,
    integrationsHealth,
    connectedIntegrations,
    totalIntegrations: integrationsHealth.length,
    clients: clientRows.length,
    activeClients: activeClients.length,
    clientValue,
    featuredClient: featuredClient
      ? {
          ...featuredClient,
          company: pickOne(featuredClient.companies),
          contact: pickOne(featuredClient.contacts),
        }
      : null,
    brand,
    brandReadiness,
    brandReadinessItems,
    campaigns: campaignRows.length,
    activeCampaigns,
    campaignValue,
    deltas,
  };
}

const PIPELINE_COLORS = [
  "#2563EB",
  "#7C3AED",
  "#F59E0B",
  "#EC4899",
  "#10B981",
  "#0EA5E9",
];

function pickOne<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function priorityRank(priority: string | null | undefined) {
  if (priority === "urgent") return 4;
  if (priority === "high") return 3;
  if (priority === "medium") return 2;
  if (priority === "low") return 1;
  return 0;
}

function extractCampaignValue(metrics: Record<string, unknown> | null) {
  if (!metrics) return 0;
  const value =
    metrics.revenue ??
    metrics.attributed_revenue ??
    metrics.pipeline_value ??
    metrics.value ??
    0;
  return Number(value) || 0;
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
