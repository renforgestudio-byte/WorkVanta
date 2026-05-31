import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ToggleSwitchProps {
  /** Form field name (submitted only when checked). */
  name: string;
  defaultChecked?: boolean;
  label?: string;
  description?: string;
  icon?: ReactNode;
  /** Tailwind bg + text for the icon tile. */
  iconBg?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * Pure-CSS toggle switch built on a native checkbox — works inside
 * server-action forms with no client JS. When used standalone (no label),
 * just renders the switch; with label/description it renders a full row.
 */
export function ToggleSwitch({
  name,
  defaultChecked,
  label,
  description,
  icon,
  iconBg = "bg-slate-100 text-slate-600",
  disabled,
  className,
}: ToggleSwitchProps) {
  const control = (
    <label
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center",
        disabled && "cursor-not-allowed opacity-50",
        !label && className
      )}
    >
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        disabled={disabled}
        className="peer sr-only"
      />
      <span className="absolute inset-0 rounded-full bg-slate-200 transition-colors peer-checked:bg-brand-blue peer-focus-visible:ring-2 peer-focus-visible:ring-brand-blue/40" />
      <span className="absolute left-0.5 h-5 w-5 rounded-full bg-brand-surface shadow-sm transition-transform peer-checked:translate-x-5" />
    </label>
  );

  if (!label) return control;

  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <div className="flex min-w-0 items-start gap-3">
        {icon ? (
          <span
            className={cn(
              "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
              iconBg
            )}
          >
            {icon}
          </span>
        ) : null}
        <div className="min-w-0">
          <div className="text-sm font-medium text-brand-deep">{label}</div>
          {description ? (
            <div className="text-xs text-brand-muted">{description}</div>
          ) : null}
        </div>
      </div>
      {control}
    </div>
  );
}
