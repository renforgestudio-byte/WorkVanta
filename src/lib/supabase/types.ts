// Schema types for the typed Supabase client.
// We use a permissive shape — column selects in this codebase are string-based,
// so we let the runtime data drive shapes. Once you run `supabase gen types`
// against the live project, replace this file with the generated output.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type WorkspaceRole = "owner" | "admin" | "manager" | "member" | "viewer";
export type Industry =
  | "real_estate"
  | "contractor"
  | "local_business"
  | "healthcare"
  | "other";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  industry: Industry;
  owner_id: string;
  logo_url: string | null;
  brand_color: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  invited_by: string | null;
  joined_at: string;
}

// Permissive row shape for tables not explicitly typed yet.
type AnyRow = Record<string, unknown>;

interface AnyTable {
  Row: AnyRow;
  Insert: AnyRow;
  Update: AnyRow;
  Relationships: never[];
}

export interface Database {
  public: {
    Tables: {
      profiles: AnyTable;
      workspaces: AnyTable;
      workspace_members: AnyTable;
      workspace_invitations: AnyTable;
      business_profiles: AnyTable;
      companies: AnyTable;
      contacts: AnyTable;
      clients: AnyTable;
      leads: AnyTable;
      pipelines: AnyTable;
      pipeline_stages: AnyTable;
      deals: AnyTable;
      tasks: AnyTable;
      calendar_events: AnyTable;
      meetings: AnyTable;
      timesheets: AnyTable;
      sops: AnyTable;
      sop_steps: AnyTable;
      sop_instances: AnyTable;
      sop_instance_steps: AnyTable;
      documents: AnyTable;
      brand_profiles: AnyTable;
      brand_assets: AnyTable;
      creative_templates: AnyTable;
      creative_projects: AnyTable;
      campaigns: AnyTable;
      // Messaging (V8 §19) — supersedes the legacy inbox_* pair that
      // migration 0006 introduced. Dropped in 0018.
      message_channels: AnyTable;
      message_threads: AnyTable;
      thread_participants: AnyTable;
      messages: AnyTable;
      message_attachments: AnyTable;
      message_templates: AnyTable;
      message_provider_accounts: AnyTable;
      message_assignments: AnyTable;
      message_ai_drafts: AnyTable;
      message_tags: AnyTable;
      message_thread_tags: AnyTable;
      read_receipts: AnyTable;
      delivery_logs: AnyTable;
      webhook_events: AnyTable;
      sync_jobs: AnyTable;
      automation_rules: AnyTable;
      automation_logs: AnyTable;
      integrations: AnyTable;
      integration_connections: AnyTable;
      ai_provider_settings: AnyTable;
      ai_requests: AnyTable;
      activity_logs: AnyTable;
      audit_logs: AnyTable;
      subscriptions: AnyTable;
      usage_records: AnyTable;
      billing_invoices: AnyTable;
      // Phase 1: super-admin + CMS + RBAC
      cms_pages: AnyTable;
      cms_sections: AnyTable;
      cms_assets: AnyTable;
      testimonials: AnyTable;
      faqs: AnyTable;
      platform_updates: AnyTable;
      industry_solutions: AnyTable;
      pricing_plans: AnyTable;
      pricing_features: AnyTable;
      ai_addons: AnyTable;
      feature_flags: AnyTable;
      platform_banners: AnyTable;
      roles: AnyTable;
      permissions: AnyTable;
      role_permissions: AnyTable;
      notifications: AnyTable;
      approvals: AnyTable;
      // Shared utilities (0011/0015)
      legal_pages: AnyTable;
      comments: AnyTable;
      mentions: AnyTable;
      internal_notes: AnyTable;
      saved_views: AnyTable;
      user_table_preferences: AnyTable;
      import_jobs: AnyTable;
      import_job_rows: AnyTable;
      export_jobs: AnyTable;
      // AI BYOK (0014)
      ai_provider_catalog: AnyTable;
      ai_model_catalog: AnyTable;
      workspace_ai_provider_settings: AnyTable;
      ai_provider_connection_tests: AnyTable;
      ai_usage_limits: AnyTable;
      ai_usage_events: AnyTable;
      ai_billing_events: AnyTable;
      ai_feature_model_settings: AnyTable;
      // Phase 1 foundation (0016 / 0017 / 0018)
      files: AnyTable;
      file_versions: AnyTable;
      file_permissions: AnyTable;
      file_links: AnyTable;
      file_activity_logs: AnyTable;
      external_file_references: AnyTable;
      record_attachments: AnyTable;
      templates: AnyTable;
      template_categories: AnyTable;
      template_variables: AnyTable;
      forms: AnyTable;
      form_fields: AnyTable;
      form_submissions: AnyTable;
      form_submission_files: AnyTable;
      approval_requests: AnyTable;
      approval_steps: AnyTable;
      approval_decisions: AnyTable;
      integration_accounts: AnyTable;
      integration_oauth_tokens: AnyTable;
      integration_sync_logs: AnyTable;
      plan_feature_limits: AnyTable;
      subscription_items: AnyTable;
      search_index: AnyTable;
      // Phase 5: CRM activities + referrals
      crm_activities: AnyTable;
      referrals: AnyTable;
      // Phase 6: Real Estate
      properties: AnyTable;
      units: AnyTable;
      tenants: AnyTable;
      leases: AnyTable;
      rent_payments: AnyTable;
      maintenance_requests: AnyTable;
      showings: AnyTable;
      property_transactions: AnyTable;
      // Phase 6: Finance
      invoices: AnyTable;
      invoice_lines: AnyTable;
      expenses: AnyTable;
      payments: AnyTable;
      payroll_runs: AnyTable;
      claims: AnyTable;
      owner_statements: AnyTable;
      // Phase 6: Healthcare (PHI)
      patients: AnyTable;
      providers: AnyTable;
      appointments: AnyTable;
      encounters: AnyTable;
      care_plans: AnyTable;
      lab_results: AnyTable;
      prescriptions: AnyTable;
      phi_access_logs: AnyTable;
      // Phase 6b: Contractors / Field Service
      vendors: AnyTable;
      projects: AnyTable;
      estimates: AnyTable;
      work_orders: AnyTable;
      field_jobs: AnyTable;
      safety_incidents: AnyTable;
      inspections: AnyTable;
      inventory_items: AnyTable;
      purchase_orders: AnyTable;
      // Phase 6b: Local Business
      bookings: AnyTable;
      reviews: AnyTable;
      customer_feedback: AnyTable;
      surveys: AnyTable;
      survey_responses: AnyTable;
      service_requests: AnyTable;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
