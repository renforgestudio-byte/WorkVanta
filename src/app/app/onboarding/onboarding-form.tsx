"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  Building2,
  HardHat,
  Stethoscope,
  Store,
  Sparkles,
  Boxes,
} from "lucide-react";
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
  {
    id: "other" as const,
    label: "Other",
    description: "Something else — tell us what.",
    icon: Boxes,
  },
];

export function OnboardingForm({
  defaultName,
  defaultEmail,
}: {
  defaultName: string;
  defaultEmail: string;
}) {
  const router = useRouter();
  const [industry, setIndustry] =
    useState<(typeof INDUSTRIES)[number]["id"]>("real_estate");
  const [customLabel, setCustomLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [redirectTo, setRedirectTo] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const disabled = pending || Boolean(redirectTo);

  useEffect(() => {
    if (!redirectTo) return;
    router.replace(redirectTo);
    router.refresh();
  }, [redirectTo, router]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (industry === "other" && customLabel.trim().length < 2) {
      setError("Please tell us what kind of business this is.");
      return;
    }
    const formData = new FormData(e.currentTarget);
    formData.set("industry", industry);
    startTransition(async () => {
      const res = await createWorkspaceAction(formData);
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setSuccess("Workspace created. Opening your dashboard...");
      setRedirectTo(res.redirectTo);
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
                disabled={disabled}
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
        {industry === "other" ? (
          <div className="space-y-1.5 pt-1">
            <label
              className="text-xs font-medium text-brand-ink"
              htmlFor="custom_industry_label"
            >
              What kind of business is it?
            </label>
            <input
              id="custom_industry_label"
              name="custom_industry_label"
              required
              disabled={disabled}
              className="input"
              placeholder="e.g. Photography studio, Auto detailing, Consulting"
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
            />
          </div>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-brand-ink">Your name</label>
          <input
            name="full_name"
            required
            defaultValue={defaultName}
            disabled={disabled}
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
            disabled={disabled}
            className="input"
            placeholder="Acme Real Estate"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-brand-ink">
            Business phone (optional)
          </label>
          <input
            name="business_phone"
            disabled={disabled}
            className="input"
            placeholder="(555) 555-0100"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-brand-ink">
            Website (optional)
          </label>
          <input
            name="website"
            type="url"
            disabled={disabled}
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

      {success ? (
        <div
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
          aria-live="polite"
        >
          {success}
        </div>
      ) : null}

      <button type="submit" disabled={disabled} className="btn-primary w-full">
        {pending || redirectTo ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Sparkles className="h-4 w-4" />
        )}
        {redirectTo
          ? "Opening dashboard..."
          : pending
            ? "Creating workspace..."
            : "Create workspace"}
      </button>
    </form>
  );
}
