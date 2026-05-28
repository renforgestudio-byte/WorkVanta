import "server-only";
import type { ReactNode } from "react";
import { requireSuperAdmin } from "@/lib/auth/super-admin";

/**
 * Server-component wrapper that asserts the caller is the configured Super
 * Admin before rendering children. The `/admin/layout.tsx` already calls
 * `requireSuperAdmin()`, so wrapping pages in `<AdminGuard>` is normally
 * redundant.
 *
 * Use this when:
 *   - A page lives outside `/admin/*` (e.g. an internal report at `/internal/foo`)
 *     and you want defense-in-depth at the component layer.
 *   - You want to surface the guard explicitly in code review.
 *
 * Failure mode: `requireSuperAdmin()` redirects to /setup-required or /app
 * — no error UI is rendered here.
 */
export async function AdminGuard({ children }: { children: ReactNode }) {
  await requireSuperAdmin();
  return <>{children}</>;
}
