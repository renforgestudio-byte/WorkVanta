"use client";

import Link from "next/link";
import Image from "next/image";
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
  Mail,
  MessageCircle,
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
  ScanLine,
  Package,
  Star,
  Sliders,
  Truck,
  ShoppingCart,
  Pill,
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
  activeHrefs?: string[];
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
      {
        href: "/app/dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
        match: "exact",
        activeHrefs: ["/app"],
      },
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
          { href: "/app/crm/leads", label: "Leads", icon: Target, activeHrefs: ["/app/leads"] },
          { href: "/app/crm/pipeline", label: "Pipeline", icon: Briefcase, activeHrefs: ["/app/pipeline"] },
          { href: "/app/crm/deals", label: "Deals", icon: Briefcase },
          { href: "/app/crm/companies", label: "Companies", icon: Building2, activeHrefs: ["/app/companies"] },
          { href: "/app/crm/contacts", label: "Contacts", icon: Users, activeHrefs: ["/app/contacts"] },
          { href: "/app/crm/activities", label: "Activities", icon: Activity },
          { href: "/app/crm/referrals", label: "Referrals", icon: Gift },
        ],
      },
      {
        href: "/app/crm/clients",
        label: "Clients",
        icon: UserSquare2,
        activeHrefs: ["/app/clients"],
        children: [
          { href: "/app/crm/clients/all", label: "All", icon: UserSquare2, activeHrefs: ["/app/clients/all"] },
          { href: "/app/crm/clients/active", label: "Active", icon: UserSquare2, activeHrefs: ["/app/clients/active"] },
          { href: "/app/crm/clients/health", label: "Health", icon: UserSquare2, activeHrefs: ["/app/clients/health"] },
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
        href: "/app/real-estate/properties",
        label: "Properties",
        icon: Building,
        activeHrefs: ["/app/properties"],
        children: [
          { href: "/app/real-estate/properties", label: "All Properties", icon: Building, match: "exact", activeHrefs: ["/app/properties"] },
          { href: "/app/real-estate/units", label: "Units", icon: Building2, activeHrefs: ["/app/properties/units"] },
          { href: "/app/real-estate/tenants", label: "Tenants", icon: Users, activeHrefs: ["/app/properties/tenants"] },
          { href: "/app/real-estate/leases", label: "Leases", icon: FileText, activeHrefs: ["/app/properties/leases"] },
          { href: "/app/real-estate/rent-collection", label: "Rent", icon: Wallet, activeHrefs: ["/app/properties/rent-collection"] },
          { href: "/app/real-estate/maintenance", label: "Maintenance", icon: Workflow, activeHrefs: ["/app/properties/maintenance"] },
          { href: "/app/real-estate/transactions", label: "Transactions", icon: Receipt, activeHrefs: ["/app/properties/transactions"] },
          { href: "/app/real-estate/showings", label: "Showings", icon: CalendarClock, activeHrefs: ["/app/properties/showings"] },
          { href: "/app/real-estate/listings", label: "Listings", icon: FileStack },
          { href: "/app/real-estate/portfolio", label: "Portfolio", icon: BarChart3 },
          { href: "/app/real-estate/commissions", label: "Commissions", icon: Star },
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
          { href: "/app/finance/payments", label: "Payments", icon: Wallet },
          { href: "/app/finance/expense-reports", label: "Expense Reports", icon: CreditCard },
          { href: "/app/finance/payroll", label: "Payroll", icon: UsersRound },
          { href: "/app/finance/claims", label: "Claims", icon: ClipboardList },
          { href: "/app/finance/owner-statements", label: "Owner Statements", icon: BarChart3 },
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
          { href: "/app/field-service/work-orders", label: "Work Orders", icon: ListTodo },
          { href: "/app/field-service/field-jobs", label: "Field Jobs", icon: Briefcase },
          { href: "/app/field-service/scheduling", label: "Scheduling", icon: CalendarDays },
          { href: "/app/field-service/estimates", label: "Estimates", icon: FileText },
          { href: "/app/field-service/proposals", label: "Proposals", icon: FileText },
          { href: "/app/field-service/quotes", label: "Quotes", icon: FileText },
          { href: "/app/field-service/contracts", label: "Contracts", icon: FileStack },
          { href: "/app/field-service/inspections", label: "Inspections", icon: CheckSquare },
          { href: "/app/field-service/purchase-orders", label: "Purchase Orders", icon: ShoppingCart },
          { href: "/app/field-service/logistics", label: "Logistics", icon: Truck },
          { href: "/app/field-service/assets", label: "Assets", icon: Package },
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
          { href: "/app/local-business/messaging", label: "Messaging", icon: MessageCircle },
          { href: "/app/local-business/reviews", label: "Reviews", icon: Star },
          { href: "/app/local-business/feedback", label: "Feedback", icon: Megaphone },
          { href: "/app/local-business/surveys", label: "Surveys", icon: ClipboardList },
          { href: "/app/local-business/csat", label: "CSAT", icon: Sparkles },
          { href: "/app/local-business/nps", label: "NPS", icon: LineChart },
          { href: "/app/local-business/forms", label: "Forms", icon: FormInput },
          { href: "/app/local-business/form-submissions", label: "Submissions", icon: FileStack },
          { href: "/app/local-business/service-requests", label: "Service Requests", icon: LifeBuoy },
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
          { href: "/app/healthcare/care-plans", label: "Care Plans", icon: ClipboardList },
          { href: "/app/healthcare/lab-results", label: "Lab Results", icon: FlaskConical },
          { href: "/app/healthcare/pharmacy", label: "Pharmacy", icon: Pill },
          { href: "/app/healthcare/clinical-billing", label: "Clinical Billing", icon: Receipt },
          { href: "/app/healthcare/messages", label: "Messages", icon: MessageCircle },
          { href: "/app/healthcare/caregiver-scheduling", label: "Caregiver Scheduling", icon: CalendarDays },
          { href: "/app/healthcare/visit-verification", label: "Visit Verification", icon: CheckSquare },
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
      { href: "/app/media", label: "Media Library", icon: ImageIcon, activeHrefs: ["/app/media-library"] },
    ],
  },
  {
    title: "Brand & Creative",
    items: [
      {
        href: "/app/brand-assets",
        label: "Brand",
        icon: Palette,
        activeHrefs: ["/app/brand-studio", "/app/brand/assets"],
        children: [
          { href: "/app/brand-intelligence", label: "Intelligence", icon: Sparkles, activeHrefs: ["/app/brand-studio"] },
          { href: "/app/brand-assets", label: "Assets", icon: ImageIcon, activeHrefs: ["/app/brand-studio"] },
          { href: "/app/brand-scanner", label: "Scanner", icon: ScanLine, activeHrefs: ["/app/brand-studio"] },
          { href: "/app/brand-guidelines", label: "Guidelines", icon: FileText, activeHrefs: ["/app/brand-studio"] },
        ],
      },
      {
        href: "/app/creative-projects",
        label: "Creative",
        icon: Wand2,
        activeHrefs: ["/app/creative-studio", "/app/brand/creative-studio"],
        children: [
          { href: "/app/creative-projects", label: "Projects", icon: Wand2, activeHrefs: ["/app/creative-studio"] },
          { href: "/app/poster-generator", label: "Poster Generator", icon: Palette, activeHrefs: ["/app/creative-studio"] },
        ],
      },
    ],
  },
  {
    title: "Growth",
    items: [
      {
        href: "/app/campaigns",
        label: "Campaigns",
        icon: Megaphone,
        children: [
          { href: "/app/campaigns", label: "Campaigns", icon: Megaphone, match: "exact" },
          { href: "/app/campaigns/builder", label: "Builder", icon: Wand2 },
          { href: "/app/campaigns/analytics", label: "Analytics", icon: LineChart },
        ],
      },
      {
        href: "/app/messages",
        label: "Messages",
        icon: Inbox,
        activeHrefs: ["/app/inbox"],
        children: [
          { href: "/app/messages/inbox", label: "Inbox", icon: Inbox, activeHrefs: ["/app/inbox"] },
          { href: "/app/messages/team", label: "Team", icon: UsersRound },
          { href: "/app/messages/clients", label: "Clients", icon: UserSquare2 },
          { href: "/app/messages/leads", label: "Leads", icon: Target },
          { href: "/app/messages/email", label: "Email", icon: Mail },
          { href: "/app/messages/meta", label: "Meta", icon: MessageCircle },
          { href: "/app/messages/whatsapp", label: "WhatsApp", icon: MessageCircle },
        ],
      },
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
      { href: "/app/integrations", label: "Integrations", icon: Plug2, activeHrefs: ["/app/settings/integrations"] },
      {
        href: "/app/billing",
        label: "Billing & Plan",
        icon: CreditCard,
        children: [
          { href: "/app/billing/plan", label: "Plan", icon: CreditCard, activeHrefs: ["/app/billing"] },
          { href: "/app/billing/usage", label: "Usage", icon: BarChart3, activeHrefs: ["/app/settings/ai/usage"] },
          { href: "/app/billing/invoices", label: "Invoices", icon: Receipt },
          { href: "/app/billing/add-ons", label: "AI Add-ons", icon: Sparkles },
        ],
      },
      {
        href: "/app/settings",
        label: "Settings",
        icon: Settings,
        match: "exact",
        children: [
          { href: "/app/settings/workspace", label: "Workspace", icon: Building2 },
          { href: "/app/settings/team", label: "Users & Roles", icon: UsersRound },
          { href: "/app/settings/preferences", label: "Preferences", icon: Sliders },
          { href: "/app/settings/security", label: "Security", icon: Shield },
          { href: "/app/settings/audit-logs", label: "Audit Logs", icon: Activity },
          { href: "/app/settings/integrations", label: "Integrations", icon: Plug2 },
          { href: "/app/settings/ai-provider", label: "AI Provider", icon: Sparkles },
          { href: "/app/settings/ai/usage", label: "AI Usage", icon: BarChart3 },
        ],
      },
      {
        href: "/app/profile",
        label: "Profile",
        icon: UserCog,
        match: "exact",
        children: [
          { href: "/app/profile", label: "My Profile", icon: UserCog, match: "exact" },
          { href: "/app/profile/security", label: "Security", icon: Shield },
        ],
      },
    ],
  },
];

function isActive(item: Item, pathname: string): boolean {
  const paths = [item.href, ...(item.activeHrefs ?? [])];
  if (item.match === "exact") return paths.some((path) => pathname === path);
  return paths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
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
          ? "flex h-screen w-[288px] shrink-0 flex-col bg-sidebar text-sidebar-text"
          : "hidden h-screen w-[288px] shrink-0 flex-col border-r border-white/10 bg-sidebar text-sidebar-text lg:flex"
      }
    >
      <div className="flex items-center gap-3 px-5 pb-3 pt-5">
        <Image
          src="/assets/brand/workvanta-favicon.png"
          alt="WorkVanta"
          width={32}
          height={32}
          className="h-8 w-8"
        />
        <div>
          <div className="text-base font-semibold leading-tight text-white">
            WorkVanta
          </div>
          <div className="text-[11px] font-medium uppercase tracking-wider text-sidebar-muted">
            Business Command Center
          </div>
        </div>
      </div>

      <div className="mx-4 mb-4 mt-3">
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

      <nav
        className="scroll-fade-mask flex-1 overflow-y-auto px-3 pb-4"
        aria-label="Workspace navigation"
      >
        {SECTIONS.map((section) => (
          <div key={section.title} className="mb-4">
            <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted">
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
                const current = active || childActive;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        "group flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-white/30",
                        active
                          ? "bg-gradient-to-r from-brand-violet to-brand-blue text-white shadow-sm"
                          : childActive
                            ? "bg-white/10 text-white"
                          : "text-sidebar-text hover:bg-white/5"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                    {hasChildren && showChildren ? (
                      <ul className="ml-3 mt-1 space-y-0.5 border-l border-white/10 pl-2">
                        {item.children!.map((child) => {
                          const ChildIcon = child.icon;
                          const childIsActive = isActive(child, pathname);
                          return (
                            <li key={child.href}>
                              <Link
                                href={child.href}
                                aria-current={
                                  childIsActive ? "page" : undefined
                                }
                                className={cn(
                                  "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] transition-colors focus:outline-none focus:ring-2 focus:ring-white/25",
                                  childIsActive
                                    ? "bg-white/10 text-white"
                                    : "text-sidebar-muted hover:bg-white/5 hover:text-sidebar-text"
                                )}
                              >
                                <ChildIcon className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">{child.label}</span>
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
        className="mx-4 mb-3 flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-brand-blue to-brand-violet px-3 py-2.5 text-sm font-semibold text-white shadow-sm ring-1 ring-white/10 hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-white/30"
      >
        <Plus className="h-4 w-4" />
        Quick Create
      </Link>

      <Link
        href="/app/profile"
        className="mx-3 mb-3 flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2.5 ring-1 ring-white/10 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/30"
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
