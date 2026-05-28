"use client";

import { useEffect, useState, useTransition } from "react";
import { ColumnToggle, type ColumnDef } from "@/components/ui/column-toggle";
import { saveTablePreferences } from "@/app/actions/table-prefs";

interface PersistentColumnToggleProps {
  scope: string;
  columns: ColumnDef[];
  /** Default visible column keys when no preference is saved. */
  defaultVisible?: string[];
  /** Currently visible columns (from server preference). Parent owns state. */
  visible: Set<string>;
  /** Called whenever visibility changes — parent should re-render the table. */
  onChange: (next: Set<string>) => void;
  className?: string;
}

/**
 * Wraps ColumnToggle and persists the chosen visible-column set to
 * user_table_preferences. Saves are debounced to avoid hammering the action
 * on every checkbox click.
 */
export function PersistentColumnToggle({
  scope,
  columns,
  visible,
  onChange,
  className,
}: PersistentColumnToggleProps) {
  const [pending, setPending] = useState(false);
  const [, startTransition] = useTransition();

  // Debounce persistence to ~500ms after the last toggle.
  useEffect(() => {
    setPending(true);
    const t = setTimeout(() => {
      startTransition(async () => {
        await saveTablePreferences({
          scope,
          visible_columns: Array.from(visible),
        });
        setPending(false);
      });
    }, 500);
    return () => clearTimeout(t);
  }, [scope, visible]);

  return (
    <ColumnToggle
      columns={columns}
      visible={visible}
      onChange={onChange}
      className={className}
    />
  );
}

/**
 * Helper: derive an initial visible Set given the saved preference (which may
 * be empty) and the canonical column defs. Required columns are always on.
 */
export function deriveInitialVisible(
  columns: ColumnDef[],
  saved: string[] | undefined,
  defaultVisible: string[] | undefined
): Set<string> {
  const required = columns.filter((c) => c.required).map((c) => c.key);
  if (saved && saved.length > 0) return new Set([...required, ...saved]);
  if (defaultVisible && defaultVisible.length > 0)
    return new Set([...required, ...defaultVisible]);
  return new Set(columns.map((c) => c.key));
}
