import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Users" };

interface UserRow {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  is_super_admin: boolean;
  created_at: string;
}

export default async function AdminUsersPage() {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, avatar_url, is_super_admin, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  const rows = (data ?? []) as UserRow[];

  const columns: Column<UserRow>[] = [
    {
      key: "name",
      header: "User",
      cell: (r) => (
        <div className="flex items-center gap-3">
          <Avatar
            name={r.full_name ?? r.email}
            src={r.avatar_url}
            size="sm"
          />
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-brand-ink">
              {r.full_name ?? r.email.split("@")[0]}
            </div>
            <div className="truncate text-xs text-brand-muted">{r.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Platform role",
      cell: (r) =>
        r.is_super_admin ? (
          <Badge tone="violet">Super admin</Badge>
        ) : (
          <Badge tone="slate">User</Badge>
        ),
    },
    {
      key: "created",
      header: "Joined",
      cell: (r) => (
        <span className="text-xs text-brand-muted">
          {new Date(r.created_at).toLocaleDateString()}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Users"
        description="Every authenticated account on the platform. Workspace roles are managed inside each workspace."
      />
      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {error.message}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState title="No users yet" description="No signups have occurred." />
      ) : (
        <DataTable columns={columns} rows={rows} getRowKey={(r) => r.id} />
      )}
    </div>
  );
}
