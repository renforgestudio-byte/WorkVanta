"use client";

import { useState, useTransition } from "react";
import { Loader2, Building2, HardHat, Stethoscope, Store, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { createWorkspaceAction } from "./actions";

const INDUSTRIES = [
  {
    id: "real_estate" as const,
    label: "Real Estate",
    description: "Agents, brokers, and teams.",
    icon: Building2,
  },
  {
    id: "contractor" as const,
    label: "Contractor",
    description: "Construction, remodeling, home services.",
    icon: HardHat,
  },
  {
    id: "local_business" as const,
    label: "Local Business",
    description: "Service businesses with clients.",
    icon: Store,
  },
  {
    id: "healthcare" as const,
    label: "Healthcare / Clinic",
    description: "Practices, providers, and home care.",
    icon: Stethoscope,
  },
];

export function OnboardingForm({
  defaultName,
  defaultEmail,
}: {
  defaultName: string;
  defaultEmail: string;
}) {
  const [industry, setIndustry] = useState<typeof INDUSTRIES[number]["id"]>("real_estate");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    formData.set("industry", industry);
    startTransition(async () => {
      const res = await createWorkspaceAction(formData);
      if (res?.error) setError(res.error);
    });
  }

  return (
    <form className="space-y-6" onSubmit={onSubmit}>
      <div className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
          Choose your industry
        </div>
        <div className="grid grid-cols-2 gap-3">
          {INDUSTRIES.map((opt) => {
            const Icon = opt.icon;
            const active = industry === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setIndustry(opt.id)}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-3 text-left transition-colors",
                  active
                    ? "border-brand-violet bg-violet-50/50 ring-1 ring-brand-violet/20"
                    : "border-brand-border hover:bg-slate-50"
                )}
              >
                <span
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-lg",
                    active
                      ? "bg-gradient-to-br from-brand-blue to-brand-violet text-white"
                      : "bg-slate-100 text-brand-ink"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-sm font-medium text-brand-deep">
                    {opt.label}
                  </div>
                  <div className="text-xs text-brand-muted">
                    {opt.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-brand-ink">Your name</label>
          <input
            name="full_name"
            required
            defaultValue={defaultName}
            className="input"
            placeholder="Jane Smith"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-brand-ink">Email</label>
          <input className="input" value={defaultEmail} disabled readOnly />
        </div>
        <div className="space-y-1.5 md:col-span-2">
          <label className="text-xs font-medium text-brand-ink">
            Workspace name
          </label>
          <input
            name="workspace_name"
            required
            className="input"
            placeholder="Acme Real Estate"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-brand-ink">
            Business phone (optional)
          </label>
          <input name="business_phone" className="input" placeholder="(555) 555-0100" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-brand-ink">
            Website (optional)
          </label>
          <input
            name="website"
            type="url"
            className="input"
            placeholder="https://"
          />
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        Create workspace
      </button>
    </form>
  );
}
