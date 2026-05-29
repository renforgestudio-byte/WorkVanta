import { PermissionDeniedState } from "@/components/auth/auth-states";

export const dynamic = "force-dynamic";
export const metadata = { title: "Access denied" };

// Landing page for permission-denied redirects from requirePermission(). Renders
// inside the workspace shell (the user has a valid workspace — just not this
// permission).
export default async function NoAccessPage({
  searchParams,
}: {
  searchParams: Promise<{ perm?: string }>;
}) {
  const { perm } = await searchParams;
  return <PermissionDeniedState permission={perm} />;
}
