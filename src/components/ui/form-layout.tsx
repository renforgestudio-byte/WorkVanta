import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FormLayoutProps {
  children: ReactNode;
  /** Two-column desktop layout (label/help on left, fields on right). */
  variant?: "stacked" | "split";
  className?: string;
}

/**
 * Standard wrapper for any form. Provides spacing, max width, and the
 * "stacked" or "split" arrangement V8 §6.4 calls for.
 *
 * Pages compose <FormLayout><FormSection><FieldGroup>...<SubmitBar>.
 */
export function FormLayout({
  children,
  variant = "stacked",
  className,
}: FormLayoutProps) {
  return (
    <form
      className={cn(
        "space-y-6",
        variant === "split" && "lg:space-y-8",
        className
      )}
      noValidate
    >
      {children}
    </form>
  );
}

interface FormSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

export function FormSection({
  title,
  description,
  children,
  className,
}: FormSectionProps) {
  return (
    <section
      className={cn(
        "grid gap-4 rounded-2xl border border-brand-border bg-brand-surface p-5 lg:grid-cols-[260px_1fr] lg:gap-8 lg:p-6",
        className
      )}
    >
      <header>
        <h3 className="text-sm font-semibold text-brand-deep">{title}</h3>
        {description ? (
          <p className="mt-1 text-xs text-brand-muted">{description}</p>
        ) : null}
      </header>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function FieldGroup({
  children,
  columns = 1,
  className,
}: {
  children: ReactNode;
  columns?: 1 | 2 | 3;
  className?: string;
}) {
  const colClass =
    columns === 3
      ? "sm:grid-cols-3"
      : columns === 2
        ? "sm:grid-cols-2"
        : "";
  return (
    <div className={cn("grid grid-cols-1 gap-4", colClass, className)}>
      {children}
    </div>
  );
}
