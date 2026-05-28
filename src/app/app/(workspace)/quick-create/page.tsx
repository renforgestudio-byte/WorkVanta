import Link from "next/link";
import {
  Building2,
  Briefcase,
  ListTodo,
  Target,
  UserSquare2,
  CalendarDays,
  BookOpenCheck,
  FileText,
  Megaphone,
  Workflow,
  Timer,
  Wand2,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { requireWorkspaceContext } from "@/lib/workspace-context";

const ITEMS = [
  { type: "lead", label: "Lead", description: "Capture a new prospect.", icon: Target },
  { type: "deal", label: "Deal", description: "Add a deal to the pipeline.", icon: Briefcase },
  { type: "company", label: "Company", description: "Track a new organization.", icon: Building2 },
  { type: "client", label: "Client", description: "Promote a contact to a client.", icon: UserSquare2 },
  { type: "task", label: "Task", description: "Plan work to be done.", icon: ListTodo },
  { type: "event", label: "Calendar event", description: "Schedule a meeting, call, or block.", icon: CalendarDays },
  { type: "timesheet", label: "Time entry", description: "Log hours on a project.", icon: Timer },
  { type: "sop", label: "SOP", description: "Document a process.", icon: BookOpenCheck },
  { type: "document", label: "Document", description: "Upload a file.", icon: FileText },
  { type: "campaign", label: "Campaign", description: "Launch a marketing campaign.", icon: Megaphone },
  { type: "automation", label: "Automation", description: "Automate a workflow.", icon: Workflow },
  { type: "creative", label: "Creative project", description: "Start a new creative project.", icon: Wand2 },
];

export default async function QuickCreatePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  await requireWorkspaceContext();
  const sp = await searchParams;
  const focused = sp.type;
  const focusedItem = ITEMS.find((i) => i.type === focused);

  return (
    <div className="space-y-6">
      <PageHeader
        title={focusedItem ? `New ${focusedItem.label}` : "Quick create"}
        subtitle={
          focusedItem
            ? focusedItem.description
            : "Pick what you want to create. Inline create forms are coming next sprint."
        }
      />
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Inline create modals are in the next sprint. For now, this page lists
        every entity you can create. Buttons are real entry points — they will
        open create flows once shipped. No silent buttons.
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.type}
              href={destinationFor(item.type)}
              className="card flex items-start gap-3 p-5 transition hover:bg-slate-50"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-blue to-brand-violet text-white">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-semibold text-brand-deep">
                  {item.label}
                </div>
                <div className="text-xs text-brand-muted">
                  {item.description}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function destinationFor(type: string) {
  switch (type) {
    case "lead":
      return "/app/leads";
    case "deal":
      return "/app/pipeline";
    case "company":
      return "/app/companies";
    case "client":
      return "/app/clients";
    case "task":
      return "/app/tasks";
    case "event":
      return "/app/calendar";
    case "timesheet":
      return "/app/timesheets";
    case "sop":
      return "/app/sops";
    case "document":
      return "/app/documents";
    case "campaign":
      return "/app/campaigns";
    case "automation":
      return "/app/automations";
    case "creative":
      return "/app/creative-studio";
    case "invite":
      return "/app/settings";
    default:
      return "/app";
  }
}
