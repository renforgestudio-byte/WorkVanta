import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface FormBannerProps {
  message?: string | null;
  tone?: "error" | "success" | "info";
  className?: string;
}

/**
 * Single-line form banner for top-of-form messages from server actions
 * (e.g. "Email already in use", "Saved", "Pending verification"). Renders
 * nothing when `message` is falsy.
 *
 * For field-level errors use the `error` prop on Field / TextArea / Select.
 * For multi-error summaries use ValidationSummary from form-field.tsx.
 */
export function FormBanner({ message, tone = "error", className }: FormBannerProps) {
  if (!message) return null;

  const styles = {
    error: "border-red-200 bg-red-50 text-red-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    info: "border-blue-200 bg-blue-50 text-blue-900",
  } as const;
  const Icon =
    tone === "success" ? CheckCircle2 : tone === "info" ? Info : AlertCircle;

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-xl border px-3 py-2 text-sm",
        styles[tone],
        className
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
