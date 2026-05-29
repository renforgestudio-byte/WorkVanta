"use client";

import { useEffect, useState } from "react";

export interface SavedViewClient {
  id: string;
  scope: string;
  name: string;
  description?: string | null;
  config: Record<string, unknown>;
  is_shared: boolean;
  is_default: boolean;
  created_by: string;
  created_at: string;
}

export function useSavedViews(scope: string) {
  const [views, setViews] = useState<SavedViewClient[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  async function fetchViews() {
    if (!scope) return;
    setLoading(true);
    try {
      const r = await fetch(`/api/saved-views?scope=${encodeURIComponent(scope)}`);
      const json = await r.json();
      if (json.error) setError(json.error);
      else setViews(json.views ?? []);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchViews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, nonce]);

  async function createView(payload: { scope: string; name: string; description?: string | null; config: Record<string, unknown>; is_shared?: boolean; is_default?: boolean; }) {
    const res = await fetch(`/api/saved-views`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (json.error) throw new Error(json.error);
    // refresh local list
    setNonce((n) => n + 1);
    return json.id as string;
  }

  async function updateView(id: string, payload: Partial<{ name: string; description: string | null; config: Record<string, unknown>; is_shared: boolean; is_default: boolean; }>) {
    const res = await fetch(`/api/saved-views/${id}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (json.error) throw new Error(json.error);
    setNonce((n) => n + 1);
    return json.id as string;
  }

  async function deleteView(id: string) {
    const res = await fetch(`/api/saved-views/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (json.error) throw new Error(json.error);
    setNonce((n) => n + 1);
    return json.id as string;
  }

  return { views, loading, error, createView, updateView, deleteView, refresh: fetchViews } as const;
}
