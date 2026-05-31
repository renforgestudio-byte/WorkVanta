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
  Zap,
} from "lucide-react";

interface Step {
  title: string;
  desc: string;
  href: string;
  icon: typeof UserPlus;
  gradient: string;
  step: number;
}

const STEPS: Step[] = [
  {
    title: "Add your first contact",
    desc: "Start your CRM — add the people and companies you work with.",
    href: "/app/crm/contacts",
    icon: UserPlus,
    gradient: "from-blue-500 to-blue-600",
    step: 1,
  },
  {
    title: "Create a deal",
    desc: "Track opportunities through your pipeline stages.",
    href: "/app/crm/pipeline",
    icon: Briefcase,
    gradient: "from-violet-500 to-violet-600",
    step: 2,
  },
  {
    title: "Add a task",
    desc: "Capture what needs doing and assign owners.",
    href: "/app/tasks",
    icon: ListTodo,
    gradient: "from-cyan-500 to-cyan-600",
    step: 3,
  },
  {
    title: "Invite your team",
    desc: "Bring colleagues into this workspace.",
    href: "/app/settings",
    icon: Users2,
    gradient: "from-emerald-500 to-emerald-600",
    step: 4,
  },
  {
    title: "Connect an integration",
    desc: "Link Google Workspace, Microsoft 365, Meta and more.",
    href: "/app/integrations",
    icon: Plug,
    gradient: "from-amber-500 to-orange-500",
    step: 5,
  },
  {
    title: "Set up your brand",
    desc: "Add your logo, colors, and brand assets.",
    href: "/app/brand-studio",
    icon: Palette,
    gradient: "from-pink-500 to-rose-500",
    step: 6,
  },
];

export function DashboardGettingStarted({
  workspaceName,
}: {
  workspaceName: string;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-brand-border shadow-sm">
      {/* Hero banner */}
      <div className="relative overflow-hidden bg-[#060E1E] px-6 py-8 sm:px-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-600/20 blur-[60px]" />
        <div className="pointer-events-none absolute -left-8 bottom-0 h-32 w-64 rounded-full bg-violet-600/15 blur-[50px]" />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-300">
            <Sparkles className="h-3.5 w-3.5 text-brand-cyan" />
            Getting started
          </span>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">
            Welcome to{" "}
            <span className="bg-gradient-to-r from-[#38BDF8] to-[#818CF8] bg-clip-text text-transparent">
              {workspaceName}
            </span>
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
            Your workspace is live with real data from day one. Complete these
            six steps to unlock pipeline visibility, team execution, and client
            context.
          </p>
          <div className="mt-4 flex items-center gap-2">
            <Zap className="h-4 w-4 text-brand-cyan" />
            <span className="text-xs font-semibold text-brand-cyan">
              6 steps · usually takes under 15 minutes
            </span>
          </div>
        </div>
      </div>

      {/* Step grid */}
      <ul className="grid grid-cols-1 gap-3 bg-brand-subtle/50 p-5 sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <li key={step.title}>
              <Link
                href={step.href}
                className="group relative flex h-full cursor-pointer items-start gap-3 overflow-hidden rounded-xl border border-brand-border bg-brand-surface p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-brand-blue/30 hover:shadow-elevated"
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm ${step.gradient}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-semibold text-brand-deep truncate">
                      {step.title}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-brand-blue opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
                  </div>
                  <p className="mt-0.5 text-xs leading-5 text-brand-muted">
                    {step.desc}
                  </p>
                </div>
                <span className="pointer-events-none absolute right-2 top-2 text-[10px] font-bold text-slate-200">
                  {step.step}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
