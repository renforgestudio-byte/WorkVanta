"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShieldCheck,
  LayoutDashboard,
  FileText,
  CreditCard,
  Sparkles,
  Megaphone,
  Building2,
  HelpCircle,
  ScrollText,
  Users,
  Layers,
  Plug2,
  Wallet,
  ScrollIcon,
  Flag,
  Cog,
  Cpu,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Item {
  href: string;
  label: string;
  icon: typeof Users;
  match?: "exact" | "prefix";
}
interface Section {
  title: string;
  items: Item[];
}

const SECTIONS: Section[] = [
  {
    title: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, match: "exact" },
    ],
  },
  {
    title: "Content",
    items: [
      { href: "/admin/cms", label: "CMS overview", icon: Layers, match: "exact" },
      { href: "/admin/cms/pages", label: "Pages", icon: FileText },
      { href: "/admin/updates", label: "Updates / News", icon: Megaphone },
      { href: "/admin/testimonials", label: "Testimonials", icon: Sparkles },
      { href: "/admin/faqs", label: "FAQs", icon: HelpCircle },
      { href: "/admin/industries", label: "Industry pages", icon: Building2 },
      { href: "/admin/legal", label: "Legal pages", icon: ScrollText },
    ],
  },
  {
    title: "Commercial",
    items: [
      { href: "/admin/pricing", label: "Pricing plans", icon: CreditCard },
      { href: "/admin/add-ons", label: "AI add-ons", icon: Sparkles },
      { href: "/admin/billing", label: "Billing health", icon: Wallet },
    ],
  },
  {
    title: "Platform",
    items: [
      { href: "/admin/users", label: "Users", icon: Users },
      { href: "/admin/workspaces", label: "Workspaces", icon: Layers },
      { href: "/admin/integrations", label: "Integration catalog", icon: Plug2 },
      { href: "/admin/ai-providers", label: "AI providers", icon: Cpu },
      { href: "/admin/platform-banners", label: "Platform banners", icon: Megaphone },
      { href: "/admin/audit", label: "Audit log", icon: ScrollIcon },
      { href: "/admin/feature-flags", label: "Feature flags", icon: Flag },
      { href: "/admin/settings", label: "Settings", icon: Cog },
    ],
  },
];

function isActive(item: Item, pathname: string): boolean {
  if (item.match === "exact") return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AdminSidebar() {
  const pathname = usePathname();
  return (
    <aside className="hidden h-screen w-[260px] shrink-0 flex-col bg-sidebar text-sidebar-text lg:flex">
      <div className="flex items-center gap-2 px-5 pt-5 pb-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-violet to-brand-blue text-white">
          <ShieldCheck className="h-4 w-4" />
        </div>
        <div>
          <div className="text-base font-semibold leading-tight text-white">
            WorkVanta
          </div>
          <div className="text-[11px] uppercase tracking-wider text-sidebar-muted">
            Super Admin
          </div>
        </div>
      </div>

      <div className="mx-4 mt-3 mb-4 rounded-xl bg-amber-500/15 px-3 py-2 ring-1 ring-amber-300/30">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-200">
          Restricted
        </div>
        <div className="text-[12px] text-amber-100/90">
          One-account access only
        </div>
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
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <Link
        href="/app"
        className="mx-3 mb-3 flex items-center justify-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-xs font-medium text-white ring-1 ring-white/10 hover:bg-white/10"
      >
        Exit to workspace
      </Link>
    </aside>
  );
}
