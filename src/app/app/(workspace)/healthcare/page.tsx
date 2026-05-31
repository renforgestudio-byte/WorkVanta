import Link from "next/link";
import {
  ArrowUpRight,
  HeartPulse,
  Users,
  CalendarClock,
  Stethoscope,
  ClipboardList,
  FlaskConical,
  Pill,
  Receipt,
  MessageCircle,
  CalendarDays,
  CheckSquare,
} from "lucide-react";
import { DashboardShell } from "@/components/app-shell/dashboard-shell";
import {
  ModuleOverviewGrid,
  ModuleQuickLinks,
} from "@/components/modules/module-overview-grid";
import { MetricCard } from "@/components/ui/metric-grid";
import { Panel } from "@/components/ui/panel";
import { Badge } from "@/components/ui/badge";
import { formatNumber } from "@/lib/utils";
import { requireWorkspaceContext } from "@/lib/workspace-context";
import { getWorkspaceTableCounts } from "@/lib/services/module-counts";
import {
  listPatients,
  listAppointments,
  listProviders,
} from "@/lib/services/verticals";

export const metadata = { title: "Healthcare" };

const MODULES = [
  { key: "patients", href: "/app/healthcare/patients", icon: Users, label: "Patients", description: "Patient roster and profiles.", color: "text-brand-blue", bg: "bg-blue-50" },
  { key: "appointments", href: "/app/healthcare/appointments", icon: CalendarClock, label: "Appointments", description: "Scheduled visits and bookings.", color: "text-brand-violet", bg: "bg-violet-50" },
  { key: "encounters", href: "/app/healthcare/encounters", icon: Stethoscope, label: "Encounters", description: "Clinical visit records.", color: "text-brand-cyan", bg: "bg-cyan-50" },
  { key: "carePlans", href: "/app/healthcare/care-plans", icon: ClipboardList, label: "Care Plans", description: "Treatment and care programs.", color: "text-emerald-700", bg: "bg-emerald-50" },
  { key: "labResults", href: "/app/healthcare/lab-results", icon: FlaskConical, label: "Lab Results", description: "Diagnostic and test results.", color: "text-amber-700", bg: "bg-amber-50" },
  { key: "prescriptions", href: "/app/healthcare/pharmacy", icon: Pill, label: "Pharmacy", description: "Prescriptions and dispensing.", color: "text-orange-700", bg: "bg-orange-50" },
  { key: "claims", href: "/app/healthcare/clinical-billing", icon: Receipt, label: "Clinical Billing", description: "Insurance claims and billing.", color: "text-rose-700", bg: "bg-rose-50" },
  { key: "messages", href: "/app/healthcare/messages", icon: MessageCircle, label: "Secure Messages", description: "HIPAA-compliant messaging.", color: "text-teal-700", bg: "bg-teal-50" },
  { key: "appointments", href: "/app/healthcare/caregiver-scheduling", icon: CalendarDays, label: "Caregiver Scheduling", description: "Home care shift management.", color: "text-indigo-700", bg: "bg-indigo-50" },
  { key: "appointments", href: "/app/healthcare/visit-verification", icon: CheckSquare, label: "Visit Verification", description: "EVV and visit confirmation.", color: "text-slate-600", bg: "bg-slate-100" },
  { key: "providers", href: "/app/healthcare/providers", icon: HeartPulse, label: "Providers", description: "Clinicians and care team.", color: "text-purple-700", bg: "bg-purple-50" },
];

export default async function HealthcarePage() {
  const ctx = await requireWorkspaceContext();
  const [patients, appointments, providers, moduleCounts] = await Promise.all([
    listPatients(ctx.workspace.id),
    listAppointments(ctx.workspace.id),
    listProviders(ctx.workspace.id),
    getWorkspaceTableCounts(ctx.workspace.id, [
      { key: "encounters", table: "encounters" },
      { key: "carePlans", table: "care_plans" },
      { key: "labResults", table: "lab_results" },
      { key: "prescriptions", table: "prescriptions" },
      { key: "claims", table: "claims", excludeDeleted: true },
      {
        key: "messages",
        table: "message_threads",
        filters: [{ column: "channel_type", value: "healthcare" }],
        excludeDeleted: true,
      },
    ]),
  ]);

  const now = new Date();
  const activePatients = (patients as any[]).filter((p) => p.status === "active").length;
  const todayAppts = (appointments as any[]).filter((a) => {
    const d = new Date(a.scheduled_at);
    return d.toDateString() === now.toDateString();
  }).length;
  const upcomingAppts = (appointments as any[]).filter((a) => {
    return (
      (a.status === "scheduled" || a.status === "confirmed") &&
      new Date(a.scheduled_at) >= now
    );
  }).length;

  const recentAppointments = (appointments as any[])
    .filter((a) => new Date(a.scheduled_at) >= now)
    .sort(
      (a, b) =>
        new Date(a.scheduled_at).getTime() -
        new Date(b.scheduled_at).getTime()
    )
    .slice(0, 5);
  const liveCounts: Record<string, number | null> = {
    patients: patients.length,
    appointments: appointments.length,
    providers: providers.length,
    encounters: moduleCounts.encounters?.count ?? null,
    carePlans: moduleCounts.carePlans?.count ?? null,
    labResults: moduleCounts.labResults?.count ?? null,
    prescriptions: moduleCounts.prescriptions?.count ?? null,
    claims: moduleCounts.claims?.count ?? null,
    messages: moduleCounts.messages?.count ?? null,
  };
  const moduleItems = MODULES.map((module) => ({
    href: module.href,
    icon: module.icon,
    label: module.label,
    description: module.description,
    iconClassName: module.color,
    iconBgClassName: module.bg,
    recordCount: liveCounts[module.key],
  }));

  return (
    <DashboardShell
      eyebrow="Healthcare"
      title="Healthcare"
      subtitle="Patient management, clinical workflows, and care coordination."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Total Patients"
          value={formatNumber(patients.length)}
          hint={`${formatNumber(activePatients)} active`}
          icon={<Users className="h-4 w-4" />}
        />
        <MetricCard
          label="Today's Appointments"
          value={formatNumber(todayAppts)}
          hint={`${formatNumber(upcomingAppts)} upcoming`}
          icon={<CalendarClock className="h-4 w-4" />}
          iconBg="bg-violet-50 text-brand-violet"
        />
        <MetricCard
          label="Providers"
          value={formatNumber(providers.length)}
          hint="Care team members"
          icon={<HeartPulse className="h-4 w-4" />}
          iconBg="bg-rose-50 text-rose-700"
        />
        <MetricCard
          label="Total Appointments"
          value={formatNumber(appointments.length)}
          hint="All time"
          icon={<Stethoscope className="h-4 w-4" />}
          iconBg="bg-emerald-50 text-emerald-700"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel
          title="Upcoming Appointments"
          subtitle="Scheduled and confirmed visits"
          action={
            <Link href="/app/healthcare/appointments" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-blue">
              All appointments <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {recentAppointments.length === 0 ? (
            <p className="py-6 text-center text-sm text-brand-muted">No appointments scheduled yet.</p>
          ) : (
            <div className="divide-y divide-brand-border">
              {recentAppointments.map((a: any) => (
                <div key={a.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-brand-violet">
                    <CalendarClock className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-brand-deep">
                      {a.patient_name ?? "Unknown patient"}
                    </div>
                    <div className="text-xs text-brand-muted">
                      {new Date(a.scheduled_at).toLocaleString()} · {a.provider_name ?? "No provider"}
                    </div>
                  </div>
                  <Badge tone={a.status === "completed" ? "green" : a.status === "cancelled" ? "red" : "blue"}>
                    {String(a.status).replace(/_/g, " ")}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel
          title="Care Modules"
          subtitle="Quick access to clinical workflows"
        >
          <ModuleQuickLinks items={moduleItems} />
        </Panel>
      </div>

      <ModuleOverviewGrid items={moduleItems} />
    </DashboardShell>
  );
}
