import "server-only";
import { createServerClient } from "@/lib/supabase/server";

/**
 * Phase 6 vertical service layer — Real Estate, Finance, Healthcare list +
 * detail fetchers. Kept separate from the core services/index.ts so the CRM
 * file stays manageable. Every query is workspace-scoped; RLS is defense in
 * depth.
 */

function one<T>(v: T | T[] | null | undefined): T | null {
  if (!v) return null;
  return Array.isArray(v) ? v[0] ?? null : v;
}

// ---------------- Real Estate ----------------

export async function listProperties(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("properties")
    .select("id,name,property_type,status,city,state,beds,baths,square_feet,list_price,market_value,created_at")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(300);
  return data ?? [];
}

export async function getPropertyDetail(workspaceId: string, id: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("properties")
    .select("*")
    .eq("id", id)
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!data) return null;
  const [units, leases, maintenance] = await Promise.all([
    supabase.from("units").select("id,unit_number,status,beds,baths,market_rent").eq("property_id", id).eq("workspace_id", workspaceId),
    supabase.from("leases").select("id,status,start_date,end_date,monthly_rent,tenant_id,tenants:tenant_id(full_name)").eq("property_id", id).eq("workspace_id", workspaceId).is("deleted_at", null),
    supabase.from("maintenance_requests").select("id,title,status,priority,reported_at").eq("property_id", id).eq("workspace_id", workspaceId).order("reported_at", { ascending: false }).limit(20),
  ]);
  return {
    property: data,
    units: units.data ?? [],
    leases: (leases.data ?? []).map((l) => ({ ...l, tenant_name: one(l.tenants as unknown as { full_name: string } | null)?.full_name ?? null })),
    maintenance: maintenance.data ?? [],
  };
}

export async function listUnits(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("units")
    .select("id,unit_number,status,beds,baths,market_rent,property_id,properties:property_id(name)")
    .eq("workspace_id", workspaceId)
    .order("unit_number", { ascending: true })
    .limit(300);
  return ((data ?? []) as Array<Record<string, unknown> & { properties: { name: string } | { name: string }[] | null }>).map((u) => ({
    ...u,
    property_name: one(u.properties)?.name ?? null,
  }));
}

export async function listTenants(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("tenants")
    .select("id,full_name,email,phone,status,created_at")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(300);
  return data ?? [];
}

export async function listLeases(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("leases")
    .select("id,status,start_date,end_date,monthly_rent,deposit,property_id,tenant_id,properties:property_id(name),tenants:tenant_id(full_name)")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("start_date", { ascending: false })
    .limit(300);
  return ((data ?? []) as Array<Record<string, unknown> & { properties: { name: string } | { name: string }[] | null; tenants: { full_name: string } | { full_name: string }[] | null }>).map((l) => ({
    ...l,
    property_name: one(l.properties)?.name ?? null,
    tenant_name: one(l.tenants)?.full_name ?? null,
  }));
}

export async function listRentPayments(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("rent_payments")
    .select("id,amount,due_date,paid_date,status,method,tenant_id,tenants:tenant_id(full_name)")
    .eq("workspace_id", workspaceId)
    .order("due_date", { ascending: false })
    .limit(300);
  return ((data ?? []) as Array<Record<string, unknown> & { tenants: { full_name: string } | { full_name: string }[] | null }>).map((p) => ({
    ...p,
    tenant_name: one(p.tenants)?.full_name ?? null,
  }));
}

export async function listMaintenance(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("maintenance_requests")
    .select("id,title,status,priority,reported_at,cost,property_id,properties:property_id(name)")
    .eq("workspace_id", workspaceId)
    .order("reported_at", { ascending: false })
    .limit(300);
  return ((data ?? []) as Array<Record<string, unknown> & { properties: { name: string } | { name: string }[] | null }>).map((m) => ({
    ...m,
    property_name: one(m.properties)?.name ?? null,
  }));
}

export async function listShowings(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("showings")
    .select("id,scheduled_at,status,feedback,property_id,properties:property_id(name)")
    .eq("workspace_id", workspaceId)
    .order("scheduled_at", { ascending: false })
    .limit(200);
  return ((data ?? []) as Array<Record<string, unknown> & { properties: { name: string } | { name: string }[] | null }>).map((s) => ({
    ...s,
    property_name: one(s.properties)?.name ?? null,
  }));
}

export async function listPropertyTransactions(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("property_transactions")
    .select("id,transaction_type,status,amount,commission_amount,expected_close_date,closed_date,property_id,properties:property_id(name)")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(200);
  return ((data ?? []) as Array<Record<string, unknown> & { properties: { name: string } | { name: string }[] | null }>).map((t) => ({
    ...t,
    property_name: one(t.properties)?.name ?? null,
  }));
}

// ---------------- Finance ----------------

export async function listInvoices(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("invoices")
    .select("id,number,status,total,amount_paid,currency,issue_date,due_date,client_id,clients:client_id(name)")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("issue_date", { ascending: false })
    .limit(300);
  return ((data ?? []) as Array<Record<string, unknown> & { clients: { name: string } | { name: string }[] | null }>).map((i) => ({
    ...i,
    client_name: one(i.clients)?.name ?? null,
  }));
}

export async function getInvoiceDetail(workspaceId: string, id: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("invoices")
    .select("*,clients:client_id(name)")
    .eq("id", id)
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!data) return null;
  const [lines, payments] = await Promise.all([
    supabase.from("invoice_lines").select("id,description,quantity,unit_price,amount,position").eq("invoice_id", id).order("position", { ascending: true }),
    supabase.from("payments").select("id,amount,method,status,received_at").eq("invoice_id", id).order("received_at", { ascending: false }),
  ]);
  const inv = data as Record<string, unknown> & { clients: { name: string } | { name: string }[] | null };
  return {
    invoice: { ...inv, client_name: one(inv.clients)?.name ?? null },
    lines: lines.data ?? [],
    payments: payments.data ?? [],
  };
}

export async function listExpenses(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("expenses")
    .select("id,category,vendor,description,amount,currency,status,expense_date")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("expense_date", { ascending: false })
    .limit(300);
  return data ?? [];
}

export async function listPayments(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("payments")
    .select("id,amount,currency,method,status,reference,received_at,invoice_id,invoices:invoice_id(number)")
    .eq("workspace_id", workspaceId)
    .order("received_at", { ascending: false })
    .limit(300);
  return ((data ?? []) as Array<Record<string, unknown> & { invoices: { number: string } | { number: string }[] | null }>).map((p) => ({
    ...p,
    invoice_number: one(p.invoices)?.number ?? null,
  }));
}

export async function listPayrollRuns(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("payroll_runs")
    .select("id,period_start,period_end,status,total_gross,total_net,headcount")
    .eq("workspace_id", workspaceId)
    .order("period_start", { ascending: false })
    .limit(100);
  return data ?? [];
}

export async function listClaims(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("claims")
    .select("id,claim_number,claim_type,status,amount,payer,submitted_date,resolved_date")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(200);
  return data ?? [];
}

export async function listOwnerStatements(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("owner_statements")
    .select("id,period_start,period_end,gross_income,expenses,management_fee,net_disbursement,status,property_id,properties:property_id(name)")
    .eq("workspace_id", workspaceId)
    .order("period_start", { ascending: false })
    .limit(200);
  return ((data ?? []) as Array<Record<string, unknown> & { properties: { name: string } | { name: string }[] | null }>).map((s) => ({
    ...s,
    property_name: one(s.properties)?.name ?? null,
  }));
}

// ---------------- Healthcare ----------------

export async function listPatients(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("patients")
    .select("id,mrn,first_name,last_name,date_of_birth,status,phone,created_at")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("last_name", { ascending: true })
    .limit(300);
  return data ?? [];
}

export async function listAppointments(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("appointments")
    .select("id,scheduled_at,duration_minutes,appointment_type,status,reason,patient_id,provider_id,patients:patient_id(first_name,last_name),providers:provider_id(full_name)")
    .eq("workspace_id", workspaceId)
    .order("scheduled_at", { ascending: false })
    .limit(200);
  return ((data ?? []) as Array<Record<string, unknown> & {
    patients: { first_name: string | null; last_name: string | null } | { first_name: string | null; last_name: string | null }[] | null;
    providers: { full_name: string } | { full_name: string }[] | null;
  }>).map((a) => {
    const p = one(a.patients);
    return {
      ...a,
      patient_name: p ? [p.first_name, p.last_name].filter(Boolean).join(" ") : null,
      provider_name: one(a.providers)?.full_name ?? null,
    };
  });
}

export async function listProviders(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("providers")
    .select("id,full_name,credentials,specialty,npi,active")
    .eq("workspace_id", workspaceId)
    .order("full_name", { ascending: true })
    .limit(200);
  return data ?? [];
}

export async function getPatientDetail(workspaceId: string, id: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("patients")
    .select("*")
    .eq("id", id)
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!data) return null;
  const [appts, encounters, carePlans, labs, rx] = await Promise.all([
    supabase.from("appointments").select("id,scheduled_at,status,appointment_type").eq("patient_id", id).eq("workspace_id", workspaceId).order("scheduled_at", { ascending: false }).limit(20),
    supabase.from("encounters").select("id,encounter_type,status,chief_complaint,occurred_at").eq("patient_id", id).eq("workspace_id", workspaceId).order("occurred_at", { ascending: false }).limit(20),
    supabase.from("care_plans").select("id,title,status,review_date").eq("patient_id", id).eq("workspace_id", workspaceId).order("created_at", { ascending: false }).limit(10),
    supabase.from("lab_results").select("id,panel_name,status,resulted_at").eq("patient_id", id).eq("workspace_id", workspaceId).order("created_at", { ascending: false }).limit(20),
    supabase.from("prescriptions").select("id,medication,dosage,status,prescribed_at").eq("patient_id", id).eq("workspace_id", workspaceId).order("prescribed_at", { ascending: false }).limit(20),
  ]);
  return {
    patient: data,
    appointments: appts.data ?? [],
    encounters: encounters.data ?? [],
    carePlans: carePlans.data ?? [],
    labResults: labs.data ?? [],
    prescriptions: rx.data ?? [],
  };
}

export async function listEncounters(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("encounters")
    .select("id,encounter_type,status,chief_complaint,occurred_at,patient_id,patients:patient_id(first_name,last_name)")
    .eq("workspace_id", workspaceId)
    .order("occurred_at", { ascending: false })
    .limit(200);
  return ((data ?? []) as Array<Record<string, unknown> & { patients: { first_name: string | null; last_name: string | null } | { first_name: string | null; last_name: string | null }[] | null }>).map((e) => {
    const p = one(e.patients);
    return { ...e, patient_name: p ? [p.first_name, p.last_name].filter(Boolean).join(" ") : null };
  });
}

export async function listCarePlans(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("care_plans")
    .select("id,title,status,start_date,review_date,patient_id,patients:patient_id(first_name,last_name)")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(200);
  return ((data ?? []) as Array<Record<string, unknown> & { patients: { first_name: string | null; last_name: string | null } | { first_name: string | null; last_name: string | null }[] | null }>).map((c) => {
    const p = one(c.patients);
    return { ...c, patient_name: p ? [p.first_name, p.last_name].filter(Boolean).join(" ") : null };
  });
}

export async function listLabResults(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("lab_results")
    .select("id,panel_name,status,result_value,resulted_at,patient_id,patients:patient_id(first_name,last_name)")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(200);
  return ((data ?? []) as Array<Record<string, unknown> & { patients: { first_name: string | null; last_name: string | null } | { first_name: string | null; last_name: string | null }[] | null }>).map((l) => {
    const p = one(l.patients);
    return { ...l, patient_name: p ? [p.first_name, p.last_name].filter(Boolean).join(" ") : null };
  });
}

// ---------------- Contractors / Field Service ----------------

export async function listProjects(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("projects")
    .select("id,name,status,budget,start_date,due_date,progress,client_id,clients:client_id(name)")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(300);
  return ((data ?? []) as Array<Record<string, unknown> & { clients: { name: string } | { name: string }[] | null }>).map((p) => ({
    ...p,
    client_name: one(p.clients)?.name ?? null,
  }));
}

export async function listEstimates(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("estimates")
    .select("id,number,status,amount,valid_until,client_id,clients:client_id(name)")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(300);
  return ((data ?? []) as Array<Record<string, unknown> & { clients: { name: string } | { name: string }[] | null }>).map((e) => ({
    ...e,
    client_name: one(e.clients)?.name ?? null,
  }));
}

export async function listWorkOrders(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("work_orders")
    .select("id,number,title,status,priority,scheduled_at,cost,project_id,projects:project_id(name)")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(300);
  return ((data ?? []) as Array<Record<string, unknown> & { projects: { name: string } | { name: string }[] | null }>).map((w) => ({
    ...w,
    project_name: one(w.projects)?.name ?? null,
  }));
}

export async function listVendors(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("vendors")
    .select("id,name,trade,email,phone,status,rating")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("name", { ascending: true })
    .limit(300);
  return data ?? [];
}

export async function listInventory(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("inventory_items")
    .select("id,sku,name,category,quantity,unit,reorder_point,unit_cost,location")
    .eq("workspace_id", workspaceId)
    .order("name", { ascending: true })
    .limit(300);
  return data ?? [];
}

export async function listSafetyIncidents(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("safety_incidents")
    .select("id,title,severity,status,occurred_at,project_id,projects:project_id(name)")
    .eq("workspace_id", workspaceId)
    .order("occurred_at", { ascending: false })
    .limit(200);
  return ((data ?? []) as Array<Record<string, unknown> & { projects: { name: string } | { name: string }[] | null }>).map((s) => ({
    ...s,
    project_name: one(s.projects)?.name ?? null,
  }));
}

// ---------------- Local Business ----------------

export async function listBookings(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("bookings")
    .select("id,customer_name,service_name,status,scheduled_at,price")
    .eq("workspace_id", workspaceId)
    .order("scheduled_at", { ascending: false })
    .limit(300);
  return data ?? [];
}

export async function listReviews(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("reviews")
    .select("id,source,reviewer_name,rating,body,status,responded,reviewed_at")
    .eq("workspace_id", workspaceId)
    .order("reviewed_at", { ascending: false })
    .limit(200);
  return data ?? [];
}

export async function listCustomerFeedback(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("customer_feedback")
    .select("id,feedback_type,score,message,status,created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(200);
  return data ?? [];
}

export async function listServiceRequests(workspaceId: string) {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("service_requests")
    .select("id,title,channel,priority,status,created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(200);
  return data ?? [];
}

// ---------------- Messaging ----------------

export async function getThreadWithMessages(workspaceId: string, threadId: string) {
  const supabase = await createServerClient();
  const { data: thread } = await supabase
    .from("message_threads")
    .select("id,channel_type,subject,status,last_message_at")
    .eq("id", threadId)
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!thread) return null;
  const { data: messages } = await supabase
    .from("messages")
    .select("id,direction,message_type,body_text,status,sender_name,sent_at")
    .eq("thread_id", threadId)
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("sent_at", { ascending: true })
    .limit(500);
  return { thread, messages: messages ?? [] };
}
