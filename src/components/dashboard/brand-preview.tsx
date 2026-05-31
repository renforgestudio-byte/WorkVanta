import type { CSSProperties } from "react";
import { ProgressRow } from "@/components/ui/progress-row";
import { initialsFrom } from "@/lib/utils";

export function DashboardBrandPreview({
  brandName,
  tagline,
  logoUrl,
  color,
  readiness,
}: {
  brandName: string;
  tagline: string;
  logoUrl: string | null;
  color: string | null;
  readiness: number;
}) {
  const accent = color ?? "#2563EB";

  return (
    <div className="space-y-4">
      <div
        className="relative overflow-hidden rounded-xl bg-[#071126] p-5 text-white"
        style={{ "--accent": accent } as CSSProperties}
      >
        <div className="absolute right-[-40px] top-[-50px] h-40 w-40 rounded-full bg-[var(--accent)] opacity-20 blur-3xl" />
        <div className="relative flex min-h-[148px] flex-col justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo logoUrl={logoUrl} name={brandName} />
            <div>
              <div className="text-sm font-semibold">{brandName}</div>
              <div className="text-xs text-slate-400">Workspace identity</div>
            </div>
          </div>
          <div>
            <div className="max-w-[280px] text-xl font-semibold leading-tight">
              {tagline}
            </div>
            <div className="mt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              Brand consistency score
            </div>
          </div>
        </div>
      </div>
      <ProgressRow
        label="Brand Consistency Score"
        detail={`${readiness}% - profile, assets, colors, and voice`}
        value={readiness}
        color={accent}
      />
    </div>
  );
}

function BrandLogo({
  logoUrl,
  name,
}: {
  logoUrl: string | null;
  name: string;
}) {
  if (logoUrl) {
    return (
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/20">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoUrl} alt="" className="h-7 w-7 object-contain" />
      </span>
    );
  }

  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 text-sm font-semibold ring-1 ring-white/20">
      {initialsFrom(name)}
    </span>
  );
}
