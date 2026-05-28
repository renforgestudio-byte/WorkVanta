"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";

interface AdminFormProps {
  // Native <form action> discards the return value, so the wrapper does too.
  // This lets admin server actions return a result object for callers that
  // want it without breaking pages that just submit-and-forget.
  action: (formData: FormData) => unknown | Promise<unknown>;
  children: ReactNode;
  submitLabel?: string;
  cancelHref?: string;
}

/**
 * Form wrapper for admin create/edit. The form is uncontrolled — child fields
 * use `name` attributes and the server action reads from FormData. After a
 * successful action the action itself calls `revalidatePath`, so the drawer
 * stays open showing the latest state (good UX for "saved" feedback).
 */
export function AdminForm({
  action,
  children,
  submitLabel = "Save",
  cancelHref,
}: AdminFormProps) {
  return (
    <form
      action={action as (formData: FormData) => void | Promise<void>}
      className="flex flex-col gap-4"
    >
      {children}
      <div className="flex items-center justify-end gap-2 border-t border-brand-border pt-4">
        {cancelHref ? (
          <a href={cancelHref} className="btn-secondary h-9 px-3 text-sm">
            Cancel
          </a>
        ) : null}
        <SubmitBtn label={submitLabel} />
      </div>
    </form>
  );
}

function SubmitBtn({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="btn-primary h-9 px-3 text-sm disabled:opacity-50"
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {pending ? "Saving…" : label}
    </button>
  );
}
