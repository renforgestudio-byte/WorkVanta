import { Badge } from "@/components/ui/badge";

const TONE = {
  draft: "slate",
  published: "green",
  archived: "amber",
} as const;

export function CmsStatusBadge({ status }: { status: string }) {
  const tone = (TONE as Record<string, "slate" | "green" | "amber">)[status] ?? "slate";
  return <Badge tone={tone}>{status}</Badge>;
}
