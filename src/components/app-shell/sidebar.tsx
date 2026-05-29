"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Briefcase,
  Building2,
  UserSquare2,
  Target,
  ListTodo,
  CalendarDays,
  CalendarClock,
  Timer,
  BookOpenCheck,
  FileText,
  Palette,
  Wand2,
  Megaphone,
  Inbox,
  Workflow,
  BarChart3,
  Plug2,
  CreditCard,
  Settings,
  Shield,
  UserCog,
  ChevronDown,
  Plus,
  UsersRound,
  Sparkles,
  Activity,
  Bell,
  Command,
  LineChart,
  CheckSquare,
  FileStack,
  Image as ImageIcon,
  Bot,
  FormInput,
  Gift,
  Building,
  Receipt,
  HeartPulse,
  Wallet,
  Hammer,
  Store,
  Stethoscope,
  ClipboardList,
  FlaskConical,
  LifeBuoy,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Workspace } from "@/lib/supabase/types";
import { Avatar } from "@/components/ui/avatar";
import { WorkspaceSwitcher } from "./workspace-switcher";

type Item = {
  href: string;
  label: string;
  icon: typeof Users;
  match?: "exact" | "prefix";
  children?: Item[];
};

interface Section {
  title: string;
  items: Item[];
}

const SECTIONS: Section[] = [
  {
    title: "Workspace",
    items: [
      { href: "/app", label: "Dashboard", icon: LayoutDashboard, match: "exact" },
      { href: "/app/command-center", label: "Command Center", icon: Command },
      { href: "/app/activity", label: "Activity", icon: Activity },
      { href: "/app/notifications", label: "Notifications", icon: Bell },
      { href: "/app/analytics", label: "Analytics", icon: LineChart },
    ],
  },
  {
    title: "CRM",
    items: [
      {
        href: "/app/crm",
        label: "CRM",
        icon: Users,
        children: [
          { href: "/app/leads", label: "Leads", icon: Target },
          { href: "/app/pipeline", label: "Pipeline", icon: Briefcase },
          { href: "/app/crm/deals", label: "Deals", icon: Briefcase },
          { href: "/app/companies", label: "Companies", icon: Building2 },
          { href: "/app/contacts", label: "Contacts", icon: Users },
          { href: "/app/crm/activities", label: "Activities", icon: Activity },
          { href: "/app/crm/referrals", label: "Referrals", icon: Gift },
        ],
      },
      {
        href: "/app/clients",
        label: "Clients",
        icon: UserSquare2,
        children: [
          { href: "/app/clients/all", label: "All", icon: UserSquare2 },
          { href: "/app/clients/active", label: "Active", icon: UserSquare2 },
          { href: "/app/clients/health", label: "Health", icon: UserSquare2 },
        ],
      },
    ],
  },
  {
    title: "Work",
    items: [
      {
        href: "/app/tasks",
        label: "Tasks",
        icon: ListTodo,
        children: [
          { href: "/app/tasks/my", label: "My Tasks", icon: ListTodo },
          { href: "/app/tasks/all", label: "All Tasks", icon: ListTodo },
          { href: "/app/tasks/reports", label: "Team Report", icon: BarChart3 },
        ],
      },
      { href: "/app/calendar", label: "Calendar", icon: CalendarDays },
      { href: "/app/meetings", label: "Meetings", icon: CalendarClock },
      { href: "/app/approvals", label: "Approvals", icon: CheckSquare },
      {
        href: "/app/timesheets",
        label: "Timesheets",
        icon: Timer,
        children: [
          { href: "/app/timesheets", label: "My Timesheet", icon: Timer, match: "exact" },
          { href: "/app/timesheets/team", label: "Team", icon: Timer },
          { href: "/app/timesheets/approvals", label: "Approvals", icon: Timer },
        ],
      },
    ],
  },
  {
    title: "Real Estate",
    items: [
      {
        href: "/app/properties",
        label: "Properties",
        icon: Building,
        children: [
          { href: "/app/properties", label: "All properties", icon: Building, match: "exact" },
          { href: "/app/properties/leases", label: "Leases", icon: FileText },
          { href: "/app/properties/rent-collection", label: "Rent", icon: Wallet },
          { href: "/app/properties/maintenance", label: "Maintenance", icon: Workflow },
        ],
      },
    ],
  },
  {
    title: "Finance",
    items: [
      {
        href: "/app/finance/invoices",
        label: "Finance",
        icon: Receipt,
        children: [
          { href: "/app/finance/invoices", label: "Invoices", icon: Receipt },
          { href: "/app/finance/expenses", label: "Expenses", icon: CreditCard },
          { href: "/app/finance/payments", label: "Payments", icon: Wallet },
          { href: "/app/finance/owner-statements", label: "Owner statements", icon: BarChart3 },
        ],
      },
    ],
  },
  {
    title: "Field Service",
    items: [
      {
        href: "/app/field-service/projects",
        label: "Field Service",
        icon: Hammer,
        children: [
          { href: "/app/field-service/projects", label: "Projects", icon: Hammer },
          { href: "/app/field-service/work-orders", label: "Work orders", icon: ListTodo },
          { href: "/app/field-service/estimates", label: "Estimates", icon: FileText },
          { href: "/app/field-service/vendors", label: "Vendors", icon: Building2 },
          { href: "/app/field-service/inventory", label: "Inventory", icon: FileStack },
        ],
      },
    ],
  },
  {
    title: "Local Business",
    items: [
      {
        href: "/app/local-business/bookings",
        label: "Local Business",
        icon: Store,
        children: [
          { href: "/app/local-business/bookings", label: "Bookings", icon: CalendarClock },
          { href: "/app/local-business/reviews", label: "Reviews", icon: Sparkles },
          { href: "/app/local-business/feedback", label: "Feedback", icon: Megaphone },
          { href: "/app/local-business/service-requests", label: "Service requests", icon: LifeBuoy },
        ],
      },
    ],
  },
  {
    title: "Healthcare",
    items: [
      {
        href: "/app/healthcare/patients",
        label: "Healthcare",
        icon: HeartPulse,
        children: [
          { href: "/app/healthcare/patients", label: "Patients", icon: Users },
          { href: "/app/healthcare/appointments", label: "Appointments", icon: CalendarClock },
          { href: "/app/healthcare/encounters", label: "Encounters", icon: Stethoscope },
          { href: "/app/healthcare/care-plans", label: "Care plans", icon: ClipboardList },
          { href: "/app/healthcare/lab-results", label: "Lab results", icon: FlaskConical },
          { href: "/app/healthcare/providers", label: "Providers", icon: HeartPulse },
        ],
      },
    ],
  },
  {
    title: "Knowledge",
    items: [
      { href: "/app/sops", label: "SOPs", icon: BookOpenCheck },
      { href: "/app/templates", label: "Templates", icon: FileStack },
      { href: "/app/forms", label: "Forms", icon: FormInput },
      { href: "/app/documents", label: "Documents", icon: FileText },
      { href: "/app/media-library", label: "Media Library", icon: ImageIcon },
    ],
  },
  {
    title: "Brand & Creative",
    items: [
      { href: "/app/brand-studio", label: "Brand Studio", icon: Palette },
      { href: "/app/creative-studio", label: "Creative Studio", icon: Wand2 },
    ],
  },
  {
    title: "Growth",
    items: [
      { href: "/app/campaigns", label: "Campaigns", icon: Megaphone },
      { href: "/app/inbox", label: "Inbox", icon: Inbox },
      { href: "/app/ai", label: "AI Assistant", icon: Bot },
      {
        href: "/app/automations",
        label: "Automations",
        icon: Workflow,
        children: [
          { href: "/app/automations", label: "Rules", icon: Workflow, match: "exact" },
          { href: "/app/automations/history", label: "Run history", icon: Activity },
        ],
      },
      { href: "/app/reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    title: "Admin",
    items: [
      { href: "/app/integrations", label: "Integrations", icon: Plug2 },
      {
        href: "/app/billing",
        label: "Billing & Plan",
        icon: CreditCard,
        children: [
          { href: "/app/billing/add-ons", label: "AI Add-ons", icon: Sparkles },
        ],
      },
      {
        href: "/app/settings",
        label: "Settings",
        icon: Settings,
        match: "exact",
        children: [
          { href: "/app/settings/team", label: "Users & Roles", icon: UsersRound },
          { href: "/app/settings/ai-provider", label: "AI Provider", icon: Sparkles },
        ],
      },
      { href: "/app/profile", label: "Profile", icon: UserCog, match: "exact" },
      { href: "/app/profile/security", label: "Security", icon: Shield },
    ],
  },
];

function isActive(item: Item, pathname: string): boolean {
  if (item.match === "exact") return pathname === item.href;
  if (item.href === "/app") return pathname === "/app";
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

interface SidebarProps {
  workspace: Workspace | null;
  workspaces?: Workspace[];
  user: { fullName: string | null; email: string; avatarUrl: string | null };
  forceMobile?: boolean;
}

export function Sidebar({
  workspace,
  workspaces = [],
  user,
  forceMobile,
}: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={
        forceMobile
          ? "flex h-screen w-[280px] shrink-0 flex-col bg-sidebar text-sidebar-text"
          : "hidden h-screen w-[260px] shrink-0 flex-col bg-sidebar text-sidebar-text lg:flex"
      }
    >
      <div className="flex items-center gap-2 px-5 pt-5 pb-3">
        <img
          src="/assets/brand/workvanta-favicon.png"
          alt="WorkVanta"
          className="h-8 w-8"
        />
        <div>
          <div className="text-base font-semibold leading-tight text-white">
            WorkVanta
          </div>
          <div className="text-[11px] uppercase tracking-wider text-sidebar-muted">
            Business Command Center
          </div>
        </div>
      </div>

      <div className="mx-4 mt-3 mb-4">
        {workspace ? (
          <WorkspaceSwitcher
            workspaces={workspaces.length > 0 ? workspaces : [workspace]}
            activeWorkspaceId={workspace.id}
          />
        ) : (
          <div className="rounded-xl bg-white/5 px-3 py-2.5 text-xs text-sidebar-muted ring-1 ring-white/10">
            Sign in to continue
          </div>
        )}
      </div>

      <nav className="scroll-fade-mask flex-1 overflow-y-auto px-2 pb-4">
        {SECTIONS.map((section) => (
          <div key={section.title} className="mb-4">
            <div className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted">
              {section.title}
            </div>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item, pathname);
                const hasChildren = item.children && item.children.length > 0;
                const childActive =
                  hasChildren &&
                  item.children!.some((c) => isActive(c, pathname));
                const showChildren = active || childActive;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "group flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                        active
                          ? "bg-gradient-to-r from-brand-violet to-brand-blue text-white shadow-sm"
                          : "text-sidebar-text hover:bg-white/5"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                    {hasChildren && showChildren ? (
                      <ul className="ml-3 mt-0.5 border-l border-white/10 pl-2">
                        {item.children!.map((child) => {
                          const childIsActive = isActive(child, pathname);
                          return (
                            <li key={child.href}>
                              <Link
                                href={child.href}
                                className={cn(
                                  "block rounded-md px-3 py-1.5 text-[13px] transition-colors",
                                  childIsActive
                                    ? "bg-white/10 text-white"
                                    : "text-sidebar-muted hover:bg-white/5 hover:text-sidebar-text"
                                )}
                              >
                                {child.label}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <Link
        href="/app/quick-create"
        className="mx-4 mb-3 flex items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm font-medium text-white ring-1 ring-white/10 hover:bg-white/15"
      >
        <Plus className="h-4 w-4" />
        Quick Create
      </Link>

      <Link
        href="/app/profile"
        className="mx-3 mb-3 flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2.5 ring-1 ring-white/10 hover:bg-white/10"
      >
        <Avatar
          name={user.fullName ?? user.email}
          src={user.avatarUrl}
          size="sm"
        />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-white">
            {user.fullName ?? user.email.split("@")[0]}
          </div>
          <div className="truncate text-[11px] text-sidebar-muted">
            {user.email}
          </div>
        </div>
        <ChevronDown className="h-4 w-4 text-sidebar-muted" />
      </Link>
    </aside>
  );
}

// Topbar moved to src/components/app-shell/topbar.tsx (composes
// NotificationCenter / UserMenu / QuickCreateButton). The Sidebar component
// stays here as a client component because it needs usePathname.
