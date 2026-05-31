"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "overview", label: "Overview", href: "/app/settings" },
  { key: "general", label: "General", href: "/app/settings/general" },
  { key: "profile", label: "Profile", href: "/app/settings/profile" },
  { key: "workspace", label: "Workspace", href: "/app/settings/workspace" },
  { key: "team", label: "Users & Roles", href: "/app/settings/team" },
  { key: "security", label: "Security", href: "/app/settings/security" },
  { key: "notifications", label: "Notifications", href: "/app/settings/notifications" },
  { key: "preferences", label: "Preferences", href: "/app/settings/preferences" },
  { key: "integrations", label: "Integrations", href: "/app/settings/integrations" },
  { key: "ai", label: "AI Provider", href: "/app/settings/ai-provider" },
  { key: "audit", label: "Audit logs", href: "/app/settings/audit-logs" },
];

export function SettingsSubnav() {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap items-center gap-1 overflow-x-auto border-b border-brand-border">
      {TABS.map((t) => {
        const active = pathname === t.href;
        return (
          <Link
            key={t.key}
            href={t.href}
            className={cn(
              "relative -mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "border-brand-violet text-brand-deep"
                : "border-transparent text-brand-muted hover:text-brand-ink"
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
