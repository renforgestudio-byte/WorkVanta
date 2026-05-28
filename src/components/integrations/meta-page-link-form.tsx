"use client";

import { useState, useTransition } from "react";
import { Field } from "@/components/ui/form-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { linkMetaPageAction, unlinkMetaPageAction } from "@/app/actions/meta";

interface ExistingLink {
  id: string;
  page_id: string;
  page_name: string | null;
  form_id: string | null;
  last_seen_at: string | null;
}

interface Props {
  links: ExistingLink[];
}

export function MetaPageLinkForm({ links }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [okPageId, setOkPageId] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function action(formData: FormData) {
    setError(null);
    setOkPageId(null);
    const res = await linkMetaPageAction(formData);
    if (res?.error) setError(res.error);
    else setOkPageId(formData.get("page_id") as string);
  }

  function unlink(pageId: string) {
    if (!confirm(`Unlink Meta page ${pageId}?`)) return;
    setPendingId(pageId);
    setError(null);
    startTransition(async () => {
      const res = await unlinkMetaPageAction(pageId);
      if (res?.error) setError(res.error);
      setPendingId(null);
    });
  }

  return (
    <div className="space-y-4">
      {links.length > 0 ? (
        <ul className="divide-y divide-brand-border rounded-xl border border-brand-border">
          {links.map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <div className="font-medium text-brand-deep">
                  {l.page_name ?? l.page_id}
                </div>
                <div className="text-xs text-brand-muted">
                  page_id: {l.page_id}
                  {l.form_id ? ` · form_id: ${l.form_id}` : ""}
                  {l.last_seen_at
                    ? ` · last lead ${new Date(l.last_seen_at).toLocaleDateString()}`
                    : ""}
                </div>
              </div>
              <button
                type="button"
                onClick={() => unlink(l.page_id)}
                disabled={pendingId === l.page_id}
                className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
              >
                {pendingId === l.page_id ? "Unlinking…" : "Unlink"}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-brand-muted">
          No Meta pages linked yet. Add one below.
        </p>
      )}

      <form action={action} className="grid gap-3 sm:grid-cols-2">
        <Field
          label="Page ID"
          name="page_id"
          required
          placeholder="123456789012345"
        />
        <Field
          label="Page name (optional)"
          name="page_name"
          placeholder="Acme Realty"
        />
        <Field
          label="Form ID (optional)"
          name="form_id"
          placeholder="Limit ingestion to one form"
          className="sm:col-span-2"
        />
        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700 sm:col-span-2">
            {error}
          </p>
        ) : null}
        {okPageId ? (
          <p className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-700 sm:col-span-2">
            Linked page {okPageId}. New leads from this page will flow into
            this workspace.
          </p>
        ) : null}
        <div className="sm:col-span-2">
          <SubmitButton pendingLabel="Linking…">Link page</SubmitButton>
        </div>
      </form>
    </div>
  );
}
