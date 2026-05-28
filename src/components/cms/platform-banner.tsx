import Link from "next/link";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";

interface BannerRow {
  id: string;
  message: string;
  link_url: string | null;
  link_label: string | null;
  severity: "info" | "success" | "warning" | "danger" | string;
  audience: "all" | "anonymous" | "authenticated" | string;
  starts_at: string | null;
  ends_at: string | null;
}

interface Props {
  /** Pass "anonymous" on public surfaces, "authenticated" inside the app shell. */
  visitorAudience: "anonymous" | "authenticated";
  /** Max banners to render. Defaults to 1 (most recent active). */
  limit?: number;
}

/**
 * Public-side renderer for `platform_banners`. Server component — fetches on
 * every request (the RLS policy already restricts to `status = 'published'`
 * within the valid time window, so no extra filtering happens here beyond
 * audience).
 *
 * Mount once in `(marketing)/layout.tsx` (visitorAudience="anonymous") and
 * once in the workspace topbar (visitorAudience="authenticated"). The
 * `audience='all'` banners surface to both.
 */
export async function PlatformBanner({ visitorAudience, limit = 1 }: Props) {
  if (!supabaseConfigured()) return null;
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("platform_banners")
    .select("id, message, link_url, link_label, severity, audience, starts_at, ends_at")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(20); // pull a small window; we still filter by audience client-side below

  const now = Date.now();
  const visible = ((data ?? []) as BannerRow[])
    .filter((b) => b.audience === "all" || b.audience === visitorAudience)
    .filter((b) => {
      if (b.starts_at && new Date(b.starts_at).getTime() > now) return false;
      if (b.ends_at && new Date(b.ends_at).getTime() < now) return false;
      return true;
    })
    .slice(0, limit);

  if (visible.length === 0) return null;

  return (
    <div className="space-y-px">
      {visible.map((b) => (
        <BannerRow key={b.id} banner={b} />
      ))}
    </div>
  );
}

function BannerRow({ banner }: { banner: BannerRow }) {
  const tones = {
    info: "bg-blue-50 text-blue-900 border-blue-200",
    success: "bg-emerald-50 text-emerald-900 border-emerald-200",
    warning: "bg-amber-50 text-amber-900 border-amber-200",
    danger: "bg-red-50 text-red-900 border-red-200",
  } as const;
  const tone = tones[banner.severity as keyof typeof tones] ?? tones.info;
  const Icon =
    banner.severity === "danger"
      ? ShieldAlert
      : banner.severity === "warning"
        ? AlertTriangle
        : banner.severity === "success"
          ? CheckCircle2
          : Info;
  return (
    <div className={`border-b px-4 py-2 text-sm md:px-6 ${tone}`}>
      <div className="container flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 shrink-0" />
          <span>{banner.message}</span>
        </div>
        {banner.link_url ? (
          <Link
            href={banner.link_url}
            className="text-xs font-medium underline hover:opacity-80"
          >
            {banner.link_label ?? "Learn more"}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
