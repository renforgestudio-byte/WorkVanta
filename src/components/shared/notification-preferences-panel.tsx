import { Bell, Mail } from "lucide-react";

const CATEGORIES = [
  { key: "mention", label: "Mentions", desc: "When a teammate @mentions you" },
  { key: "task", label: "Task assignments", desc: "When a task is assigned to you" },
  { key: "approval", label: "Approvals", desc: "When your approval is requested" },
  { key: "billing", label: "Billing", desc: "Payment, plan, and invoice events" },
  { key: "integration", label: "Integrations", desc: "Sync failures and reconnect prompts" },
  { key: "ai", label: "AI usage", desc: "When an AI limit is reached" },
  { key: "system", label: "System", desc: "Platform announcements" },
];

/**
 * Notification preferences surface. In-app delivery for every category is
 * always on (the `notifications` table + topbar center already work). Email
 * and push delivery toggles are shown but disabled with an honest note —
 * they activate in Phase 7 when Resend/push providers are wired and a
 * `notification_preferences` table is added. No fake toggles.
 */
export function NotificationPreferencesPanel() {
  return (
    <div className="card overflow-hidden">
      <div className="border-b border-brand-border px-5 py-3">
        <h2 className="text-sm font-semibold text-brand-deep">
          Notification preferences
        </h2>
        <p className="text-xs text-brand-muted">
          In-app notifications are always on. Email &amp; push delivery activate
          when a provider is connected (Phase 7).
        </p>
      </div>
      <table className="min-w-full text-sm">
        <thead className="bg-brand-subtle text-xs uppercase tracking-wider text-brand-muted">
          <tr>
            <th className="px-5 py-2 text-left">Category</th>
            <th className="px-3 py-2 text-center">
              <span className="inline-flex items-center gap-1">
                <Bell className="h-3.5 w-3.5" /> In-app
              </span>
            </th>
            <th className="px-3 py-2 text-center">
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" /> Email
              </span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-brand-border">
          {CATEGORIES.map((c) => (
            <tr key={c.key}>
              <td className="px-5 py-3">
                <div className="font-medium text-brand-ink">{c.label}</div>
                <div className="text-xs text-brand-muted">{c.desc}</div>
              </td>
              <td className="px-3 py-3 text-center">
                <input type="checkbox" checked readOnly className="h-4 w-4" />
              </td>
              <td className="px-3 py-3 text-center">
                <input
                  type="checkbox"
                  disabled
                  className="h-4 w-4 opacity-40"
                  title="Email delivery activates in Phase 7"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
