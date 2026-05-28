"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";

export interface PublicFormField {
  key: string;
  label: string;
  help_text: string | null;
  field_type: string;
  required: boolean;
  options_json: unknown[];
  default_value: string | null;
}

interface Props {
  slug: string;
  fields: PublicFormField[];
  successMessage?: string | null;
  /** Optional small heading. */
  title?: string;
  body?: string;
}

/**
 * Public form renderer. Renders inputs based on `form_fields`, POSTs to
 * `/api/forms/<slug>/submit`, and shows a success state inline. Field-level
 * errors come back from the server and are rendered next to each input.
 *
 * Honeypot: hidden `_company_website` text input — real users leave it
 * empty; bots fill everything. Server silently accepts but discards
 * honeypot-tripped submissions.
 */
export function PublicContactForm({
  slug,
  fields,
  successMessage,
  title,
  body,
}: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<{ message: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [values, setValues] = useState<Record<string, unknown>>(() => {
    const initial: Record<string, unknown> = {};
    fields.forEach((f) => {
      if (f.default_value !== null) initial[f.key] = f.default_value;
    });
    return initial;
  });

  function update(key: string, value: unknown) {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setFormError(null);
    setFieldErrors({});
    try {
      const honeypot =
        (document.querySelector(
          'input[name="_company_website"]'
        ) as HTMLInputElement | null)?.value ?? "";
      const res = await fetch(`/api/forms/${encodeURIComponent(slug)}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          values: { ...values, _company_website: honeypot },
          source: "public_form",
          referrer:
            typeof window !== "undefined" ? window.location.pathname : undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
        fieldErrors?: Record<string, string>;
      };
      if (!res.ok) {
        setFormError(json.error ?? "Submission failed. Please try again.");
        if (json.fieldErrors) setFieldErrors(json.fieldErrors);
        return;
      }
      setSubmitted({
        message:
          json.message ?? successMessage ?? "Thanks — we'll be in touch shortly.",
      });
    } catch {
      setFormError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <div className="font-semibold">Submitted</div>
          <p className="mt-1">{submitted.message}</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {title ? (
        <h3 className="text-lg font-semibold text-brand-deep">{title}</h3>
      ) : null}
      {body ? <p className="text-sm text-brand-muted">{body}</p> : null}
      {formError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900"
        >
          {formError}
        </div>
      ) : null}
      {fields.map((f) => (
        <FieldInput
          key={f.key}
          field={f}
          value={values[f.key]}
          error={fieldErrors[f.key]}
          onChange={(v) => update(f.key, v)}
        />
      ))}
      {/* Honeypot — invisible to users (and to assistive tech). */}
      <input
        type="text"
        name="_company_website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        className="hidden"
      />
      <button
        type="submit"
        disabled={submitting}
        className="btn-primary h-10 px-4 text-sm disabled:opacity-60"
      >
        {submitting ? "Sending…" : "Send"}
      </button>
    </form>
  );
}

function FieldInput({
  field,
  value,
  error,
  onChange,
}: {
  field: PublicFormField;
  value: unknown;
  error?: string;
  onChange: (v: unknown) => void;
}) {
  const inputId = `pf-${field.key}`;
  const common = {
    id: inputId,
    name: field.key,
    required: field.required,
    "aria-invalid": Boolean(error) || undefined,
    className: `input ${error ? "border-red-300 focus:border-red-500 focus:ring-red-100" : ""}`,
  };

  let control: React.ReactNode;
  switch (field.field_type) {
    case "section_header":
      return (
        <div className="pt-2">
          <h4 className="text-sm font-semibold text-brand-deep">{field.label}</h4>
          {field.help_text ? (
            <p className="text-xs text-brand-muted">{field.help_text}</p>
          ) : null}
        </div>
      );
    case "textarea":
      control = (
        <textarea
          {...common}
          rows={5}
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        />
      );
      break;
    case "select": {
      const options = (field.options_json ?? []) as Array<
        string | { value: string; label?: string }
      >;
      control = (
        <select
          {...common}
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">Select…</option>
          {options.map((o) => {
            const v = typeof o === "string" ? o : String(o.value);
            const l = typeof o === "string" ? o : (o.label ?? String(o.value));
            return (
              <option key={v} value={v}>
                {l}
              </option>
            );
          })}
        </select>
      );
      break;
    }
    case "checkbox":
      control = (
        <input
          type="checkbox"
          id={inputId}
          name={field.key}
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
          className="h-4 w-4"
        />
      );
      break;
    case "email":
      control = (
        <input
          {...common}
          type="email"
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        />
      );
      break;
    case "phone":
      control = (
        <input
          {...common}
          type="tel"
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        />
      );
      break;
    case "number":
    case "rating":
      control = (
        <input
          {...common}
          type="number"
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        />
      );
      break;
    case "date":
    case "time":
    case "datetime":
      control = (
        <input
          {...common}
          type={
            field.field_type === "date"
              ? "date"
              : field.field_type === "time"
                ? "time"
                : "datetime-local"
          }
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        />
      );
      break;
    case "hidden":
      return (
        <input type="hidden" name={field.key} value={String(value ?? "")} />
      );
    default:
      control = (
        <input
          {...common}
          type="text"
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
        />
      );
  }

  if (field.field_type === "checkbox") {
    return (
      <label htmlFor={inputId} className="flex items-center gap-2 text-sm">
        {control}
        <span>
          {field.label}
          {field.required ? <span className="ml-0.5 text-red-600">*</span> : null}
        </span>
        {error ? <span className="ml-2 text-xs text-red-600">{error}</span> : null}
      </label>
    );
  }

  return (
    <label htmlFor={inputId} className="block">
      <span className="text-xs font-medium text-brand-ink">
        {field.label}
        {field.required ? <span className="ml-0.5 text-red-600">*</span> : null}
      </span>
      <div className="mt-1">{control}</div>
      {error ? (
        <span className="mt-0.5 block text-xs text-red-600">{error}</span>
      ) : field.help_text ? (
        <span className="mt-0.5 block text-xs text-brand-muted">
          {field.help_text}
        </span>
      ) : null}
    </label>
  );
}
