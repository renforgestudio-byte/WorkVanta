import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";

type Tone =
  | "neutral"
  | "blue"
  | "violet"
  | "cyan"
  | "green"
  | "amber"
  | "red"
  | "slate";

const tones: Record<Tone, string> = {
  neutral: "bg-slate-100 text-slate-700",
  blue: "bg-blue-50 text-blue-700 ring-1 ring-blue-100",
  violet: "bg-violet-50 text-violet-700 ring-1 ring-violet-100",
  cyan: "bg-cyan-50 text-cyan-700 ring-1 ring-cyan-100",
  green: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100",
  amber: "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
  red: "bg-red-50 text-red-700 ring-1 ring-red-100",
  slate: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
}

export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  return (
    <span className={cn("pill", tones[tone], className)} {...props} />
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, Tone> = {
    completed: "green",
    won: "green",
    connected: "green",
    in_progress: "blue",
    "in progress": "blue",
    in_review: "violet",
    "in review": "violet",
    todo: "slate",
    new: "slate",
    blocked: "red",
    overdue: "red",
    error: "red",
    lost: "red",
    open: "blue",
    qualified: "violet",
    unqualified: "amber",
    converted: "green",
    on_hold: "amber",
    not_connected: "slate",
    "not connected": "slate",
    requires_setup: "amber",
    "requires setup": "amber",
    active: "green",
    paused: "amber",
    draft: "slate",
    scheduled: "blue",
    cancelled: "slate",
  };
  const tone = map[status.toLowerCase()] ?? "neutral";
  return <Badge tone={tone}>{status.replace(/_/g, " ")}</Badge>;
}

export function PriorityBadge({ priority }: { priority: string }) {
  const map: Record<string, Tone> = {
    low: "slate",
    medium: "blue",
    high: "amber",
    urgent: "red",
  };
  return <Badge tone={map[priority.toLowerCase()] ?? "slate"}>{priority}</Badge>;
}
