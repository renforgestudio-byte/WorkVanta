// Shared helpers for CRM detail pages — keep the page components lean.

export function pickOne<T>(v: T | T[] | null | undefined): T | null {
  if (!v) return null;
  return Array.isArray(v) ? v[0] ?? null : v;
}

export function memberOptions(
  members: Array<{
    profiles:
      | { id: string; full_name: string | null }
      | { id: string; full_name: string | null }[]
      | null;
  }>
): { id: string; name: string }[] {
  return members
    .map((m) => pickOne(m.profiles))
    .filter((p): p is { id: string; full_name: string | null } => Boolean(p))
    .map((p) => ({ id: p.id, name: p.full_name ?? "Teammate" }));
}
