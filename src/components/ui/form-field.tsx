import { cn } from "@/lib/utils";
import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { AlertCircle } from "lucide-react";

interface BaseProps {
  label: string;
  hint?: string;
  error?: string;
}

type InputProps = BaseProps & InputHTMLAttributes<HTMLInputElement>;
type TextAreaProps = BaseProps & TextareaHTMLAttributes<HTMLTextAreaElement>;
type SelectProps = BaseProps &
  SelectHTMLAttributes<HTMLSelectElement> & {
    options: { value: string; label: string }[];
  };

export function Field({ label, hint, error, className, ...rest }: InputProps) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-xs font-medium text-brand-ink">{label}</span>
      <input
        className={cn("input", error && "border-red-300 focus:border-red-500 focus:ring-red-100")}
        aria-invalid={Boolean(error) || undefined}
        {...rest}
      />
      {error ? (
        <span className="text-xs text-red-600">{error}</span>
      ) : hint ? (
        <span className="text-xs text-brand-muted">{hint}</span>
      ) : null}
    </label>
  );
}

export function TextArea({ label, hint, error, className, ...rest }: TextAreaProps) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-xs font-medium text-brand-ink">{label}</span>
      <textarea
        className={cn(
          "input min-h-[88px]",
          error && "border-red-300 focus:border-red-500 focus:ring-red-100"
        )}
        aria-invalid={Boolean(error) || undefined}
        {...rest}
      />
      {error ? (
        <span className="text-xs text-red-600">{error}</span>
      ) : hint ? (
        <span className="text-xs text-brand-muted">{hint}</span>
      ) : null}
    </label>
  );
}

export function Select({
  label,
  hint,
  error,
  options,
  className,
  ...rest
}: SelectProps) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-xs font-medium text-brand-ink">{label}</span>
      <select
        className={cn("input", error && "border-red-300 focus:border-red-500 focus:ring-red-100")}
        aria-invalid={Boolean(error) || undefined}
        {...rest}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error ? (
        <span className="text-xs text-red-600">{error}</span>
      ) : hint ? (
        <span className="text-xs text-brand-muted">{hint}</span>
      ) : null}
    </label>
  );
}

export function Checkbox({
  label,
  className,
  ...rest
}: BaseProps & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cn("flex items-center gap-2 text-sm", className)}>
      <input type="checkbox" className="h-4 w-4" {...rest} />
      <span className="text-brand-ink">{label}</span>
    </label>
  );
}

/** Date input. Uses the native `<input type="date">` so we avoid a date-picker
 *  dependency; pages can swap in a richer picker later. */
export function DatePickerField({ className, ...rest }: InputProps) {
  return <Field type="date" className={className} {...rest} />;
}

/** File input with consistent styling. Pages handle the upload separately. */
export function FileUploadField({
  label,
  hint,
  error,
  className,
  accept,
  multiple,
  name,
  required,
  disabled,
}: BaseProps & {
  className?: string;
  accept?: string;
  multiple?: boolean;
  name?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-xs font-medium text-brand-ink">{label}</span>
      <input
        type="file"
        name={name}
        accept={accept}
        multiple={multiple}
        required={required}
        disabled={disabled}
        aria-invalid={Boolean(error) || undefined}
        className={cn(
          "block w-full text-sm text-brand-ink",
          "file:mr-3 file:rounded-md file:border file:border-brand-border file:bg-brand-surface file:px-3 file:py-1.5",
          "file:text-sm file:font-medium file:text-brand-ink hover:file:bg-brand-subtle",
          error && "text-red-700"
        )}
      />
      {error ? (
        <span className="text-xs text-red-600">{error}</span>
      ) : hint ? (
        <span className="text-xs text-brand-muted">{hint}</span>
      ) : null}
    </label>
  );
}

interface ValidationSummaryProps {
  errors?: Record<string, string | string[] | undefined> | null;
  title?: string;
}

/**
 * Renders a per-form error summary. Pass the `errors` object from a server
 * action result. Renders nothing when there are no errors.
 */
export function ValidationSummary({
  errors,
  title = "Please fix the highlighted fields",
}: ValidationSummaryProps) {
  if (!errors) return null;
  const entries = Object.entries(errors)
    .map(([key, value]) => {
      const messages = Array.isArray(value)
        ? value
        : value
          ? [value]
          : [];
      return messages.length > 0 ? { key, messages } : null;
    })
    .filter((x): x is { key: string; messages: string[] } => x !== null);

  if (entries.length === 0) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 text-red-700" />
      <div className="flex-1">
        <div className="text-sm font-semibold text-red-900">{title}</div>
        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-sm text-red-900/90">
          {entries.map(({ key, messages }) =>
            messages.map((m, i) => (
              <li key={`${key}-${i}`}>
                <span className="font-medium">{key}:</span> {m}
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
