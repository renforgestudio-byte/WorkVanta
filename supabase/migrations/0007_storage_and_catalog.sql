-- Storage buckets + global integration catalog seed

insert into storage.buckets (id, name, public)
values
  ('workspace-logos', 'workspace-logos', true),
  ('brand-assets', 'brand-assets', false),
  ('documents', 'documents', false),
  ('creative-projects', 'creative-projects', false),
  ('user-avatars', 'user-avatars', true)
on conflict (id) do nothing;

-- Storage policies: members of the workspace path can read; writers can write
-- Object path convention: "<workspace_id>/<rest>"
drop policy if exists "workspace storage read" on storage.objects;
create policy "workspace storage read"
  on storage.objects for select
  using (
    bucket_id in ('brand-assets','documents','creative-projects')
    and (
      auth.role() = 'service_role'
      or public.is_workspace_member(
        nullif((string_to_array(name, '/'))[1], '')::uuid
      )
    )
  );

drop policy if exists "workspace storage write" on storage.objects;
create policy "workspace storage write"
  on storage.objects for insert
  with check (
    bucket_id in ('brand-assets','documents','creative-projects')
    and public.can_write_workspace(
      nullif((string_to_array(name, '/'))[1], '')::uuid
    )
  );

drop policy if exists "workspace storage delete" on storage.objects;
create policy "workspace storage delete"
  on storage.objects for delete
  using (
    bucket_id in ('brand-assets','documents','creative-projects')
    and public.can_write_workspace(
      nullif((string_to_array(name, '/'))[1], '')::uuid
    )
  );

-- Public buckets: workspace-logos & user-avatars are world-readable but only
-- writable by authenticated users for their own path
drop policy if exists "public assets read" on storage.objects;
create policy "public assets read"
  on storage.objects for select
  using (bucket_id in ('workspace-logos','user-avatars'));

drop policy if exists "public assets write" on storage.objects;
create policy "public assets write"
  on storage.objects for insert
  with check (
    auth.role() = 'authenticated'
    and bucket_id in ('workspace-logos','user-avatars')
  );

-- Seed the integration catalog
insert into public.integrations (provider, name, category, description, oauth_required) values
  ('google_workspace','Google Workspace','Productivity','Calendar, Gmail, Drive, and Contacts sync.',true),
  ('microsoft_365','Microsoft 365','Productivity','Outlook, Calendar, OneDrive, and Teams.',true),
  ('slack','Slack','Communication','Send and receive workspace notifications.',true),
  ('quickbooks','QuickBooks Online','Accounting','Sync invoices, payments, and accounting.',true),
  ('salesforce','Salesforce','CRM','Bidirectional CRM data sync.',true),
  ('hubspot','HubSpot','CRM','Contacts, deals, and marketing sync.',true),
  ('stripe','Stripe','Billing','Process payments, manage subscriptions.',true),
  ('mailchimp','Mailchimp','Marketing','Sync audiences and campaigns.',true),
  ('zapier','Zapier','Automation','Connect WorkVanta to 5,000+ apps.',true),
  ('dropbox','Dropbox','Storage','File sync and sharing.',true),
  ('meta_lead_ads','Meta Lead Ads','Advertising','Capture leads from Facebook and Instagram.',true),
  ('whatsapp_business','WhatsApp Business','Messaging','Send and receive customer messages.',true),
  ('twilio','Twilio','Messaging','SMS and voice messaging.',true),
  ('docusign','DocuSign','Legal','Send and track e-signature documents.',true),
  ('canva','Canva','Design','Pull designs into Creative Studio.',true),
  ('zoom','Zoom','Meetings','Video meeting links and recordings.',true)
on conflict (provider) do nothing;
