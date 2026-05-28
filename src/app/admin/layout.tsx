import type { ReactNode } from "react";
import type { Metadata } from "next";
import { requireSuperAdmin } from "@/lib/auth/super-admin";
import { AdminShell } from "@/components/admin-shell/admin-shell";

// All /admin routes are dynamic by definition — they need an authenticated
// super-admin session and database reads on every render.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Super Admin", template: "%s · WorkVanta Admin" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const ctx = await requireSuperAdmin();
  return <AdminShell user={ctx.user}>{children}</AdminShell>;
}
