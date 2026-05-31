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
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Workspace } from "@/lib/supabase/types";
import { Avatar } from "@/components/ui/avatar";
import { WorkspaceSwitcher } from "./workspace-switcher";

type Item = {
  href: string;
  label: string;
  icon: typeof Users;
  iconColor?: string;
  match?: "exact" | "prefix";
  activeHrefs?: string[];
  children?: Item[];
};

interface Section {
  title: string;
  accentClass: string;
  items: Item[];
}

const SECTIONS: Section[] = [
  {
    title: "Workspace",
    accentClass: "text-blue-400",
    items: [
      {
        href: "/app/dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
        iconColor: "text-blue-400",
        match: "exact",
        activeHrefs: ["/app"],
      },
      { href: "/app/command-center", label: "Command Center", icon: Command, iconColor: "text-blue-400" },
      { href: "/app/activity", label: "Activity", icon: Activity, iconColor: "text-blue-400" },
      { href: "/app/notifications", label: "Notifications", icon: Bell, iconColor: "text-blue-400" },
      { href: "/app/analytics", label: "Analytics", icon: LineChart, iconColor: "text-blue-400" },
    ],
  },
  {
    title: "CRM",
    accentClass: "text-sky-400",
    items: [
      {
        href: "/app/crm",
        label: "CRM",
        icon: Users,
        iconColor: "text-sky-400",
        children: [
          { href: "/app/crm/leads", label: "Leads", icon: Target, iconColor: "text-sky-400", activeHrefs: ["/app/leads"] },
          { href: "/app/crm/pipeline", label: "Pipeline", icon: Briefcase, iconColor: "text-sky-400", activeHrefs: ["/app/pipeline"] },
          { href: "/app/crm/deals", label: "Deals", icon: Briefcase, iconColor: "text-sky-400" },
          { href: "/app/crm/companies", label: "Companies", icon: Building2, iconColor: "text-sky-400", activeHrefs: ["/app/companies"] },
          { href: "/app/crm/contacts", label: "Contacts", icon: Users, iconColor: "text-sky-400", activeHrefs: ["/app/contacts"] },
          { href: "/app/crm/activities", label: "Activities", icon: Activity, iconColor: "text-sky-400" },
          { href: "/app/crm/referrals", label: "Referrals", icon: Gift, iconColor: "text-sky-400" },
        ],
      },
      {
        href: "/app/crm/clients",
        label: "Clients",
        icon: UserSquare2,
        iconColor: "text-sky-400",
        activeHrefs: ["/app/clients"],
        children: [
          { href: "/app/crm/clients/all", label: "All", icon: UserSquare2, iconColor: "text-sky-400", activeHrefs: ["/app/clients/all"] },
          { href: "/app/crm/clients/active", label: "Active", icon: UserSquare2, iconColor: "text-sky-400", activeHrefs: ["/app/clients/active"] },
          { href: "/app/crm/clients/health", label: "Health", icon: UserSquare2, iconColor: "text-sky-400", activeHrefs: ["/app/clients/health"] },
        ],
      },
    ],
  },
  {
    title: "Work",
    accentClass: "text-violet-400",
    items: [
      {
        href: "/app/tasks",
        label: "Tasks",
        icon: ListTodo,
        iconColor: "text-violet-400",
        children: [
          { href: "/app/tasks/my", label: "My Tasks", icon: ListTodo, iconColor: "text-violet-400" },
          { href: "/app/tasks/all", label: "All Tasks", icon: ListTodo, iconColor: "text-violet-400" },
          { href: "/app/tasks/reports", label: "Team Report", icon: BarChart3, iconColor: "text-violet-400" },
        ],
      },
      { href: "/app/calendar", label: "Calendar", icon: CalendarDays, iconColor: "text-violet-400" },
      { href: "/app/meetings", label: "Meetings", icon: CalendarClock, iconColor: "text-violet-400" },
      { href: "/app/approvals", label: "Approvals", icon: CheckSquare, iconColor: "text-violet-400" },
      {
        href: "/app/timesheets",
        label: "Timesheets",
        icon: Timer,
        iconColor: "text-violet-400",
        children: [
          { href: "/app/timesheets", label: "My Timesheet", icon: Timer, iconColor: "text-violet-400", match: "exact" },
          { href: "/app/timesheets/team", label: "Team", icon: Timer, iconColor: "text-violet-400" },
          { href: "/app/timesheets/approvals", label: "Approvals", icon: Timer, iconColor: "text-violet-400" },
        ],
      },
    ],
  },
  {
    title: "Real Estate",
    accentClass: "text-emerald-400",
    items: [
      {
        href: "/app/real-estate/properties",
        label: "Properties",
        icon: Building,
        iconColor: "text-emerald-400",
        activeHrefs: ["/app/properties"],
        children: [
          { href: "/app/real-estate/properties", label: "All Properties", icon: Building, iconColor: "text-emerald-400", match: "exact", activeHrefs: ["/app/properties"] },
          { href: "/app/real-estate/units", label: "Units", icon: Building2, iconColor: "text-emerald-400", activeHrefs: ["/app/properties/units"] },
          { href: "/app/real-estate/tenants", label: "Tenants", icon: Users, iconColor: "text-emerald-400", activeHrefs: ["/app/properties/tenants"] },
          { href: "/app/real-estate/leases", label: "Leases", icon: FileText, iconColor: "text-emerald-400", activeHrefs: ["/app/properties/leases"] },
          { href: "/app/real-estate/rent-collection", label: "Rent", icon: Wallet, iconColor: "text-emerald-400", activeHrefs: ["/app/properties/rent-collection"] },
          { href: "/app/real-estate/maintenance", label: "Maintenance", icon: Workflow, iconColor: "text-emerald-400", activeHrefs: ["/app/properties/maintenance"] },
          { href: "/app/real-estate/transactions", label: "Transactions", icon: Receipt, iconColor: "text-emerald-400", activeHrefs: ["/app/properties/transactions"] },
          { href: "/app/real-estate/showings", label: "Showings", icon: CalendarClock, iconColor: "text-emerald-400", activeHrefs: ["/app/properties/showings"] },
          { href: "/app/real-estate/listings", label: "Listings", icon: FileStack, iconColor: "text-emerald-400" },
          { href: "/app/real-estate/portfolio", label: "Portfolio", icon: BarChart3, iconColor: "text-emerald-400" },
          { href: "/app/real-estate/commissions", label: "Commissions", icon: Star, iconColor: "text-emerald-400" },
        ],
      },
    ],
  },
  {
    title: "Finance",
    accentClass: "text-amber-400",
    items: [
      {
        href: "/app/finance/invoices",
        label: "Finance",
        icon: Receipt,
        iconColor: "text-amber-400",
        children: [
          { href: "/app/finance/invoices", label: "Invoices", icon: Receipt, iconColor: "text-amber-400" },
          { href: "/app/finance/payments", label: "Payments", icon: Wallet, iconColor: "text-amber-400" },
          { href: "/app/finance/expense-reports", label: "Expense Reports", icon: CreditCard, iconColor: "text-amber-400" },
          { href: "/app/finance/payroll", label: "Payroll", icon: UsersRound, iconColor: "text-amber-400" },
          { href: "/app/finance/claims", label: "Claims", icon: ClipboardList, iconColor: "text-amber-400" },
          { href: "/app/finance/owner-statements", label: "Owner Statements", icon: BarChart3, iconColor: "text-amber-400" },
        ],
      },
    ],
  },
  {
    title: "Field Service",
    accentClass: "text-orange-400",
    items: [
      {
        href: "/app/field-service/projects",
        label: "Field Service",
        icon: Hammer,
        iconColor: "text-orange-400",
        children: [
          { href: "/app/field-service/projects", label: "Projects", icon: Hammer, iconColor: "text-orange-400" },
          { href: "/app/field-service/work-orders", label: "Work Orders", icon: ListTodo, iconColor: "text-orange-400" },
          { href: "/app/field-service/field-jobs", label: "Field Jobs", icon: Briefcase, iconColor: "text-orange-400" },
          { href: "/app/field-service/scheduling", label: "Scheduling", icon: CalendarDays, iconColor: "text-orange-400" },
          { href: "/app/field-service/estimates", label: "Estimates", icon: FileText, iconColor: "text-orange-400" },
          { href: "/app/field-service/proposals", label: "Proposals", icon: FileText, iconColor: "text-orange-400" },
          { href: "/app/field-service/quotes", label: "Quotes", icon: FileText, iconColor: "text-orange-400" },
          { href: "/app/field-service/contracts", label: "Contracts", icon: FileStack, iconColor: "text-orange-400" },
          { href: "/app/field-service/inspections", label: "Inspections", icon: CheckSquare, iconColor: "text-orange-400" },
          { href: "/app/field-service/purchase-orders", label: "Purchase Orders", icon: ShoppingCart, iconColor: "text-orange-400" },
          { href: "/app/field-service/logistics", label: "Logistics", icon: Truck, iconColor: "text-orange-400" },
          { href: "/app/field-service/assets", label: "Assets", icon: Package, iconColor: "text-orange-400" },
          { href: "/app/field-service/vendors", label: "Vendors", icon: Building2, iconColor: "text-orange-400" },
          { href: "/app/field-service/inventory", label: "Inventory", icon: FileStack, iconColor: "text-orange-400" },
        ],
      },
    ],
  },
  {
    title: "Local Business",
    accentClass: "text-pink-400",
    items: [
      {
        href: "/app/local-business/bookings",
        label: "Local Business",
        icon: Store,
        iconColor: "text-pink-400",
        children: [
          { href: "/app/local-business/bookings", label: "Bookings", icon: CalendarClock, iconColor: "text-pink-400" },
          { href: "/app/local-business/messaging", label: "Messaging", icon: MessageCircle, iconColor: "text-pink-400" },
          { href: "/app/local-business/reviews", label: "Reviews", icon: Star, iconColor: "text-pink-400" },
          { href: "/app/local-business/feedback", label: "Feedback", icon: Megaphone, iconColor: "text-pink-400" },
          { href: "/app/local-business/surveys", label: "Surveys", icon: ClipboardList, iconColor: "text-pink-400" },
          { href: "/app/local-business/csat", label: "CSAT", icon: Sparkles, iconColor: "text-pink-400" },
          { href: "/app/local-business/nps", label: "NPS", icon: LineChart, iconColor: "text-pink-400" },
          { href: "/app/local-business/forms", label: "Forms", icon: FormInput, iconColor: "text-pink-400" },
          { href: "/app/local-business/form-submissions", label: "Submissions", icon: FileStack, iconColor: "text-pink-400" },
          { href: "/app/local-business/service-requests", label: "Service Requests", icon: LifeBuoy, iconColor: "text-pink-400" },
        ],
      },
    ],
  },
  {
    title: "Healthcare",
    accentClass: "text-rose-400",
    items: [
      {
        href: "/app/healthcare/patients",
        label: "Healthcare",
        icon: HeartPulse,
        iconColor: "text-rose-400",
        children: [
          { href: "/app/healthcare/patients", label: "Patients", icon: Users, iconColor: "text-rose-400" },
          { href: "/app/healthcare/appointments", label: "Appointments", icon: CalendarClock, iconColor: "text-rose-400" },
          { href: "/app/healthcare/encounters", label: "Encounters", icon: Stethoscope, iconColor: "text-rose-400" },
          { href: "/app/healthcare/care-plans", label: "Care Plans", icon: ClipboardList, iconColor: "text-rose-400" },
          { href: "/app/healthcare/lab-results", label: "Lab Results", icon: FlaskConical, iconColor: "text-rose-400" },
          { href: "/app/healthcare/pharmacy", label: "Pharmacy", icon: Pill, iconColor: "text-rose-400" },
          { href: "/app/healthcare/clinical-billing", label: "Clinical Billing", icon: Receipt, iconColor: "text-rose-400" },
          { href: "/app/healthcare/messages", label: "Messages", icon: MessageCircle, iconColor: "text-rose-400" },
          { href: "/app/healthcare/caregiver-scheduling", label: "Caregiver Scheduling", icon: CalendarDays, iconColor: "text-rose-400" },
          { href: "/app/healthcare/visit-verification", label: "Visit Verification", icon: CheckSquare, iconColor: "text-rose-400" },
          { href: "/app/healthcare/providers", label: "Providers", icon: HeartPulse, iconColor: "text-rose-400" },
        ],
      },
    ],
  },
  {
    title: "Knowledge",
    accentClass: "text-teal-400",
    items: [
      { href: "/app/sops", label: "SOPs", icon: BookOpenCheck, iconColor: "text-teal-400" },
      { href: "/app/templates", label: "Templates", icon: FileStack, iconColor: "text-teal-400" },
      { href: "/app/forms", label: "Forms", icon: FormInput, iconColor: "text-teal-400" },
      { href: "/app/documents", label: "Documents", icon: FileText, iconColor: "text-teal-400" },
      { href: "/app/media", label: "Media Library", icon: ImageIcon, iconColor: "text-teal-400", activeHrefs: ["/app/media-library"] },
    ],
  },
  {
    title: "Brand & Creative",
    accentClass: "text-purple-400",
    items: [
      {
        href: "/app/brand-assets",
        label: "Brand",
        icon: Palette,
        iconColor: "text-purple-400",
        activeHrefs: ["/app/brand-studio", "/app/brand/assets"],
        children: [
          { href: "/app/brand-intelligence", label: "Intelligence", icon: Sparkles, iconColor: "text-purple-400", activeHrefs: ["/app/brand-studio"] },
          { href: "/app/brand-assets", label: "Assets", icon: ImageIcon, iconColor: "text-purple-400", activeHrefs: ["/app/brand-studio"] },
          { href: "/app/brand-scanner", label: "Scanner", icon: ScanLine, iconColor: "text-purple-400", activeHrefs: ["/app/brand-studio"] },
          { href: "/app/brand-guidelines", label: "Guidelines", icon: FileText, iconColor: "text-purple-400", activeHrefs: ["/app/brand-studio"] },
        ],
      },
      {
        href: "/app/creative-projects",
        label: "Creative",
        icon: Wand2,
        iconColor: "text-purple-400",
        activeHrefs: ["/app/creative-studio", "/app/brand/creative-studio"],
        children: [
          { href: "/app/creative-projects", label: "Projects", icon: Wand2, iconColor: "text-purple-400", activeHrefs: ["/app/creative-studio"] },
          { href: "/app/poster-generator", label: "Poster Generator", icon: Palette, iconColor: "text-purple-400", activeHrefs: ["/app/creative-studio"] },
        ],
      },
    ],
  },
  {
    title: "Growth",
    accentClass: "text-indigo-400",
    items: [
      {
        href: "/app/campaigns",
        label: "Campaigns",
        icon: Megaphone,
        iconColor: "text-indigo-400",
        children: [
          { href: "/app/campaigns", label: "Campaigns", icon: Megaphone, iconColor: "text-indigo-400", match: "exact" },
          { href: "/app/campaigns/builder", label: "Builder", icon: Wand2, iconColor: "text-indigo-400" },
          { href: "/app/campaigns/analytics", label: "Analytics", icon: LineChart, iconColor: "text-indigo-400" },
        ],
      },
      {
        href: "/app/messages",
        label: "Messages",
        icon: Inbox,
        iconColor: "text-indigo-400",
        activeHrefs: ["/app/inbox"],
        children: [
          { href: "/app/messages/inbox", label: "Inbox", icon: Inbox, iconColor: "text-indigo-400", activeHrefs: ["/app/inbox"] },
          { href: "/app/messages/team", label: "Team", icon: UsersRound, iconColor: "text-indigo-400" },
          { href: "/app/messages/clients", label: "Clients", icon: UserSquare2, iconColor: "text-indigo-400" },
          { href: "/app/messages/leads", label: "Leads", icon: Target, iconColor: "text-indigo-400" },
          { href: "/app/messages/email", label: "Email", icon: Mail, iconColor: "text-indigo-400" },
          { href: "/app/messages/meta", label: "Meta", icon: MessageCircle, iconColor: "text-indigo-400" },
          { href: "/app/messages/whatsapp", label: "WhatsApp", icon: MessageCircle, iconColor: "text-indigo-400" },
        ],
      },
      { href: "/app/ai", label: "AI Assistant", icon: Bot, iconColor: "text-indigo-400" },
      {
        href: "/app/automations",
        label: "Automations",
        icon: Workflow,
        iconColor: "text-indigo-400",
        children: [
          { href: "/app/automations", label: "Rules", icon: Workflow, iconColor: "text-indigo-400", match: "exact" },
          { href: "/app/automations/history", label: "Run history", icon: Activity, iconColor: "text-indigo-400" },
        ],
      },
      { href: "/app/reports", label: "Reports", icon: BarChart3, iconColor: "text-indigo-400" },
    ],
  },
  {
    title: "Admin",
    accentClass: "text-slate-400",
    items: [
      { href: "/app/integrations", label: "Integrations", icon: Plug2, iconColor: "text-slate-400", activeHrefs: ["/app/settings/integrations"] },
      {
        href: "/app/billing",
        label: "Billing & Plan",
        icon: CreditCard,
        iconColor: "text-slate-400",
        children: [
          { href: "/app/billing/plan", label: "Plan", icon: CreditCard, iconColor: "text-slate-400", activeHrefs: ["/app/billing"] },
          { href: "/app/billing/usage", label: "Usage", icon: BarChart3, iconColor: "text-slate-400", activeHrefs: ["/app/settings/ai/usage"] },
          { href: "/app/billing/invoices", label: "Invoices", icon: Receipt, iconColor: "text-slate-400" },
          { href: "/app/billing/add-ons", label: "AI Add-ons", icon: Sparkles, iconColor: "text-slate-400" },
        ],
      },
      {
        href: "/app/settings",
        label: "Settings",
        icon: Settings,
        iconColor: "text-slate-400",
        match: "exact",
        children: [
          { href: "/app/settings/workspace", label: "Workspace", icon: Building2, iconColor: "text-slate-400" },
          { href: "/app/settings/team", label: "Users & Roles", icon: UsersRound, iconColor: "text-slate-400" },
          { href: "/app/settings/preferences", label: "Preferences", icon: Sliders, iconColor: "text-slate-400" },
          { href: "/app/settings/security", label: "Security", icon: Shield, iconColor: "text-slate-400" },
          { href: "/app/settings/audit-logs", label: "Audit Logs", icon: Activity, iconColor: "text-slate-400" },
          { href: "/app/settings/integrations", label: "Integrations", icon: Plug2, iconColor: "text-slate-400" },
          { href: "/app/settings/ai-provider", label: "AI Provider", icon: Sparkles, iconColor: "text-slate-400" },
          { href: "/app/settings/ai/usage", label: "AI Usage", icon: BarChart3, iconColor: "text-slate-400" },
        ],
      },
      {
        href: "/app/profile",
        label: "Profile",
        icon: UserCog,
        iconColor: "text-slate-400",
        match: "exact",
        children: [
          { href: "/app/profile", label: "My Profile", icon: UserCog, iconColor: "text-slate-400", match: "exact" },
          { href: "/app/profile/security", label: "Security", icon: Shield, iconColor: "text-slate-400" },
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
  /** 0–100 workspace setup / performance score shown in the sidebar footer */
  workspaceScore?: number;
}

export function Sidebar({
  workspace,
  workspaces = [],
  user,
  forceMobile,
  workspaceScore,
}: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={
        forceMobile
          ? "flex h-full w-[272px] shrink-0 flex-col overflow-hidden bg-sidebar text-sidebar-text"
          : "hidden h-screen w-[272px] shrink-0 flex-col overflow-hidden border-r border-white/10 bg-sidebar text-sidebar-text lg:sticky lg:top-0 lg:flex lg:self-start"
      }
    >
      {/* Logo */}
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
          <div className="text-[10px] font-semibold uppercase tracking-widest text-sidebar-muted">
            Business Command Center
          </div>
        </div>
      </div>

      {/* Workspace switcher */}
      <div className="mx-4 mb-3 mt-2">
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

      {/* Navigation */}
      <nav
        className="scroll-fade-mask flex-1 overflow-y-auto px-3 pb-4"
        aria-label="Workspace navigation"
      >
        {SECTIONS.map((section) => (
          <div key={section.title} className="mb-4">
            <div className="flex items-center gap-2 px-2.5 pb-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted">
                {section.title}
              </span>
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
                const iconColorClass = item.iconColor ?? "text-sidebar-text";

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30",
                        active
                          ? "bg-gradient-to-r from-brand-violet to-brand-blue text-white shadow-sm"
                          : childActive
                          ? "bg-white/8 text-white"
                          : "text-sidebar-text hover:bg-white/5 hover:text-white"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0 transition-colors",
                          active ? "text-white" : iconColorClass
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>

                    {hasChildren && showChildren ? (
                      <ul className="ml-3.5 mt-0.5 space-y-0.5 border-l border-white/8 pl-2">
                        {item.children!.map((child) => {
                          const ChildIcon = child.icon;
                          const childIsActive = isActive(child, pathname);
                          const childIconColor = child.iconColor ?? "text-sidebar-muted";
                          return (
                            <li key={child.href}>
                              <Link
                                href={child.href}
                                aria-current={childIsActive ? "page" : undefined}
                                className={cn(
                                  "flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/25",
                                  childIsActive
                                    ? "bg-white/10 font-medium text-white"
                                    : "text-sidebar-muted hover:bg-white/5 hover:text-sidebar-text"
                                )}
                              >
                                <ChildIcon
                                  className={cn(
                                    "h-3.5 w-3.5 shrink-0 transition-colors",
                                    childIsActive ? "text-white" : childIconColor
                                  )}
                                />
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

      {/* Quick Create */}
      <Link
        href="/app/quick-create"
        className="mx-4 mb-3 flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-brand-blue to-brand-violet px-3 py-2.5 text-sm font-semibold text-white shadow-sm ring-1 ring-white/10 transition hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
      >
        <Plus className="h-4 w-4" />
        Quick Create
      </Link>

      {/* Workspace Performance */}
      {workspaceScore !== undefined ? (
        <div className="mx-3 mb-2 rounded-xl bg-white/5 px-3.5 py-3 ring-1 ring-white/8">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-sidebar-muted">
                Workspace Performance
              </div>
              <div className="mt-0.5 text-[10px] text-sidebar-muted">This Month</div>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-base font-bold leading-tight text-white">
                {workspaceScore}%
              </div>
              <div
                className={`text-[10px] font-semibold ${
                  workspaceScore >= 80
                    ? "text-emerald-400"
                    : workspaceScore >= 60
                    ? "text-sky-400"
                    : workspaceScore >= 40
                    ? "text-amber-400"
                    : "text-red-400"
                }`}
              >
                {workspaceScore >= 80
                  ? "Excellent"
                  : workspaceScore >= 60
                  ? "Good"
                  : workspaceScore >= 40
                  ? "Fair"
                  : "Needs work"}
              </div>
            </div>
          </div>
          {/* Mini progress bar */}
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                workspaceScore >= 80
                  ? "bg-emerald-500"
                  : workspaceScore >= 60
                  ? "bg-sky-500"
                  : workspaceScore >= 40
                  ? "bg-amber-500"
                  : "bg-red-500"
              }`}
              style={{ width: `${workspaceScore}%` }}
            />
          </div>
        </div>
      ) : null}

      {/* Need help */}
      <Link
        href="/app/settings"
        className="mx-3 mb-2 flex items-center gap-2 px-1 py-1.5 text-xs text-sidebar-muted transition hover:text-white focus:outline-none"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/20 text-[10px] font-bold text-sidebar-muted">
          ?
        </span>
        Need help?
        <ChevronDown className="ml-auto h-3.5 w-3.5 -rotate-90" />
      </Link>

      {/* User profile */}
      <Link
        href="/app/profile"
        className="mx-3 mb-3 flex items-center gap-2.5 rounded-xl bg-white/5 px-3 py-2.5 ring-1 ring-white/8 transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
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
        <ChevronDown className="h-4 w-4 shrink-0 text-sidebar-muted" />
      </Link>
    </aside>
  );
}
