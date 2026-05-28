import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { toggleFeatureFlag } from "@/app/actions/admin/content";

export const metadata = { title: "Feature flags" };

interface FlagRow {
  id: string;
  key: string;
  name: string;
  description: string | null;
  enabled_globally: boolean;
  rollout_percentage: number;
}

export default async function AdminFeatureFlagsPage() {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("feature_flags")
    .select("id, key, name, description, enabled_globally, rollout_percentage")
    .order("key");

  const rows = (data ?? []) as FlagRow[];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Feature flags"
        description="Toggle platform-wide features. Each flag is read by middleware or specific pages — see feature_flags.key for usage."
      />
      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {error.message}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState title="No flags yet" description="Seeded via migration 0012." />
      ) : (
        <div className="card divide-y divide-brand-border">
          {rows.map((flag) => (
            <div
              key={flag.id}
              className="flex items-center justify-between gap-4 p-4"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-brand-ink">
                  {flag.name}
                </div>
                <div className="text-xs text-brand-muted">
                  <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">
                    {flag.key}
                  </code>
                  {flag.description ? ` — ${flag.description}` : null}
                </div>
              </div>
              <form action={async (fd) => { await toggleFeatureFlag(fd); }}>
                <input type="hidden" name="key" value={flag.key} />
                <input
                  type="hidden"
                  name="enabled"
                  value={(!flag.enabled_globally).toString()}
                />
                <button
                  type="submit"
                  className={
                    flag.enabled_globally
                      ? "rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-200"
                      : "rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  }
                  aria-pressed={flag.enabled_globally}
                >
                  {flag.enabled_globally ? "On" : "Off"}
                </button>
              </form>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
