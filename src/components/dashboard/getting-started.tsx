import Link from "next/link";
import {
  ArrowUpRight,
  Briefcase,
  ListTodo,
  Palette,
  Plug,
  Sparkles,
  UserPlus,
  Users2,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * First-run dashboard state. Shown when a workspace has no real records yet
 * (no contacts, deals, leads, tasks, or activity) instead of a wall of zero
 * metrics. Every item links to a real route — no fake data, no fake progress.
 */

interface Step {
  title: string;
  desc: string;
  href: string;
  icon: typeof UserPlus;
  accent: string;
}

const STEPS: Step[] = [
  {
    title: "Add your first contact",
    desc: "Start your CRM — add the people and companies you work with.",
    href: "/app/crm/contacts",
    icon: UserPlus,
    accent: "bg-blue-50 text-brand-blue",
  },
  {
    title: "Create a deal",
    desc: "Track opportunities through your pipeline stages.",
    href: "/app/crm/pipeline",
    icon: Briefcase,
    accent: "bg-violet-50 text-brand-violet",
  },
  {
    title: "Add a task",
    desc: "Capture what needs doing and assign owners.",
    href: "/app/tasks",
    icon: ListTodo,
    accent: "bg-cyan-50 text-brand-cyan",
  },
  {
    title: "Invite your team",
    desc: "Bring colleagues into this workspace.",
    href: "/app/settings",
    icon: Users2,
    accent: "bg-emerald-50 text-emerald-700",
  },
  {
    title: "Connect an integration",
    desc: "Link Google Workspace, Microsoft 365, Meta and more.",
    href: "/app/integrations",
    icon: Plug,
    accent: "bg-amber-50 text-amber-700",
  },
  {
    title: "Set up your brand",
    desc: "Add your logo, colors, and brand assets.",
    href: "/app/brand-studio",
    icon: Palette,
    accent: "bg-pink-50 text-pink-700",
  },
];

export function DashboardGettingStarted({
  workspaceName,
}: {
  workspaceName: string;
}) {
  return (
    <div className="card overflow-hidden">
      <div className="relative overflow-hidden bg-brand-navy px-6 py-8 sm:px-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-gradient-to-br from-brand-blue/40 to-brand-violet/40 blur-3xl"
        />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white ring-1 ring-white/15">
            <Sparkles className="h-3.5 w-3.5" />
            Getting started
          </span>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">
            Welcome to {workspaceName}
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
            Your workspace is ready. Complete a few steps to bring it to life —
            every metric and view here runs on your own data, never samples.
          </p>
        </div>
      </div>

      <ul className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <li key={step.title}>
              <Link
                href={step.href}
                className="group flex h-full cursor-pointer items-start gap-3 rounded-2xl border border-brand-border bg-white p-4 transition-colors duration-200 hover:border-brand-blue/40 hover:bg-slate-50"
              >
                <span
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                    step.accent
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1 font-medium text-brand-deep">
                    <span className="truncate">{step.title}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-brand-blue opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
                  </div>
                  <p className="mt-0.5 text-sm leading-5 text-brand-muted">
                    {step.desc}
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
