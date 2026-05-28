import Link from "next/link";
import { Megaphone, Pencil, Plus } from "lucide-react";
import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminForm } from "@/components/admin/admin-form";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { Field, Select, TextArea } from "@/components/ui/form-field";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PublishConfirmModal } from "@/components/shared/publish-confirm-modal";
import {
  upsertBanner,
  publishBanner,
  unpublishBanner,
  deleteBanner,
} from "@/app/actions/admin/platform-banners";

export const metadata = { title: "Platform banners" };

interface BannerRow {
  id: string;
  message: string;
  link_url: string | null;
  link_label: string | null;
  severity: string;
  audience: string;
  status: string;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
}

const SEVERITIES = [
  { value: "info", label: "Info (blue)" },
  { value: "success", label: "Success (green)" },
  { value: "warning", label: "Warning (amber)" },
  { value: "danger", label: "Danger (red)" },
];

const AUDIENCES = [
  { value: "all", label: "Everyone" },
  { value: "anonymous", label: "Visitors (not signed in)" },
  { value: "authenticated", label: "Signed-in users" },
];

const STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

function fmtLocalDatetime(iso: string | null): string {
  if (!iso) return "";
  // Convert ISO to "YYYY-MM-DDTHH:mm" for <input type="datetime-local">.
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default async function PlatformBannersAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; new?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("platform_banners")
    .select(
      "id, message, link_url, link_label, severity, audience, status, starts_at, ends_at, created_at"
    )
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as BannerRow[];
  const editing = sp.edit ? rows.find((r) => r.id === sp.edit) ?? null : null;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Platform banners"
        description="System-wide banners shown to all visitors or signed-in users. Useful for incidents, launches, and scheduled maintenance."
        actions={
          <Link
            href="?new=1"
            className="btn-primary h-9 px-3 text-sm"
            replace
            scroll={false}
          >
            <Plus className="h-3.5 w-3.5" />
            New banner
          </Link>
        }
      />

      <section className="card overflow-hidden">
        <div className="border-b border-brand-border px-5 py-3">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-brand-violet" />
            <h2 className="text-sm font-semibold text-brand-deep">All banners</h2>
          </div>
        </div>
        {rows.length === 0 ? (
          <div className="p-8 text-center text-sm text-brand-muted">
            No banners yet. Create one — it stays hidden until you publish.
          </div>
        ) : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-brand-muted">
              <tr>
                <th className="px-4 py-2 text-left">Message</th>
                <th className="px-4 py-2 text-left">Severity</th>
                <th className="px-4 py-2 text-left">Audience</th>
                <th className="px-4 py-2 text-left">Status</th>
                <th className="px-4 py-2 text-left">Window</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5">
                    <div className="line-clamp-2 max-w-md text-brand-ink">{r.message}</div>
                    {r.link_url ? (
                      <div className="mt-0.5 text-xs text-brand-muted">
                        Link: {r.link_label ?? r.link_url}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge
                      tone={
                        r.severity === "danger"
                          ? "red"
                          : r.severity === "warning"
                            ? "amber"
                            : r.severity === "success"
                              ? "green"
                              : "blue"
                      }
                    >
                      {r.severity}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 text-brand-ink">{r.audience}</td>
                  <td className="px-4 py-2.5">
                    <Badge
                      tone={
                        r.status === "published"
                          ? "green"
                          : r.status === "archived"
                            ? "slate"
                            : "amber"
                      }
                    >
                      {r.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-brand-muted">
                    {r.starts_at ? new Date(r.starts_at).toLocaleString() : "—"}
                    <br />
                    {r.ends_at ? `to ${new Date(r.ends_at).toLocaleString()}` : "no end"}
                  </td>
                  <td className="px-4 py-2.5 text-right space-x-3">
                    <Link
                      href={`?edit=${r.id}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-brand-blue hover:underline"
                      replace
                      scroll={false}
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </Link>
                    {r.status !== "published" ? (
                      <Link
                        href={`?publish=${r.id}`}
                        replace
                        scroll={false}
                        className="text-xs font-medium text-brand-violet hover:underline"
                      >
                        Publish
                      </Link>
                    ) : (
                      <Link
                        href={`?unpublish=${r.id}`}
                        replace
                        scroll={false}
                        className="text-xs font-medium text-amber-700 hover:underline"
                      >
                        Unpublish
                      </Link>
                    )}
                    <Link
                      href={`?confirm=delete_${r.id}`}
                      replace
                      scroll={false}
                      className="text-xs font-medium text-red-700 hover:underline"
                    >
                      Delete
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* ---- Create drawer ---- */}
      <AdminDrawer title="New banner" description="Drafts are not shown to anyone.">
        <BannerForm />
      </AdminDrawer>
      {/* ---- Edit drawer (always rendered, matches when ?edit=<id>) ---- */}
      <AdminDrawer
        paramName="edit"
        match={editing ? editing.id : "__none__"}
        title="Edit banner"
      >
        {editing ? <BannerForm row={editing} /> : null}
      </AdminDrawer>

      {/* ---- Publish/unpublish/delete confirmations (URL-driven) ---- */}
      {rows.map((r) => (
        <span key={`acts-${r.id}`}>
          <PublishConfirmModal
            id={r.id}
            mode="publish"
            resourceLabel="This banner"
          >
            <form
              action={async (fd) => {
                "use server";
                await publishBanner(fd);
              }}
              className="flex justify-end gap-2"
            >
              <input type="hidden" name="id" value={r.id} />
              <Link
                href="?"
                replace
                scroll={false}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-brand-border px-4 text-sm font-medium text-brand-ink hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button type="submit" className="btn-primary h-9 px-4 text-sm">
                Publish
              </button>
            </form>
          </PublishConfirmModal>
          <PublishConfirmModal
            id={r.id}
            mode="unpublish"
            resourceLabel="This banner"
          >
            <form
              action={async (fd) => {
                "use server";
                await unpublishBanner(fd);
              }}
              className="flex justify-end gap-2"
            >
              <input type="hidden" name="id" value={r.id} />
              <Link
                href="?"
                replace
                scroll={false}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-brand-border px-4 text-sm font-medium text-brand-ink hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-amber-600 px-4 text-sm font-medium text-white hover:bg-amber-700"
              >
                Unpublish
              </button>
            </form>
          </PublishConfirmModal>
          <ConfirmDialog
            match={`delete_${r.id}`}
            title="Delete this banner?"
            description="Permanently removes the banner. Audit log will record the deletion."
          >
            <form
              action={async (fd) => {
                "use server";
                await deleteBanner(fd);
              }}
              className="flex justify-end gap-2"
            >
              <input type="hidden" name="id" value={r.id} />
              <Link
                href="?"
                replace
                scroll={false}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-brand-border px-4 text-sm font-medium text-brand-ink hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700"
              >
                Delete
              </button>
            </form>
          </ConfirmDialog>
        </span>
      ))}
    </div>
  );
}

function BannerForm({ row }: { row?: BannerRow }) {
  return (
    <AdminForm
      action={async (fd) => {
        "use server";
        await upsertBanner(fd);
      }}
      submitLabel={row ? "Save banner" : "Create banner"}
    >
      {row ? <input type="hidden" name="id" value={row.id} /> : null}
      <TextArea
        name="message"
        label="Message"
        required
        defaultValue={row?.message ?? ""}
        hint="Max 280 chars. Plain text — links use the optional URL/label below."
      />
      <Field
        name="link_url"
        label="Link URL (optional)"
        type="url"
        defaultValue={row?.link_url ?? ""}
      />
      <Field
        name="link_label"
        label="Link label (optional)"
        defaultValue={row?.link_label ?? ""}
      />
      <Select
        name="severity"
        label="Severity"
        options={SEVERITIES}
        defaultValue={row?.severity ?? "info"}
      />
      <Select
        name="audience"
        label="Audience"
        options={AUDIENCES}
        defaultValue={row?.audience ?? "all"}
      />
      <Select
        name="status"
        label="Status"
        options={STATUSES}
        defaultValue={row?.status ?? "draft"}
        hint="Drafts are never shown. Publish to make visible (within the time window)."
      />
      <Field
        name="starts_at"
        label="Starts at (optional)"
        type="datetime-local"
        defaultValue={fmtLocalDatetime(row?.starts_at ?? null)}
        hint="Empty = visible immediately when published."
      />
      <Field
        name="ends_at"
        label="Ends at (optional)"
        type="datetime-local"
        defaultValue={fmtLocalDatetime(row?.ends_at ?? null)}
        hint="Empty = stays visible until unpublished."
      />
    </AdminForm>
  );
}
