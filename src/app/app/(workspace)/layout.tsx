import { AppShell } from "@/components/app-shell/app-shell";
import { requireWorkspaceContext } from "@/lib/workspace-context";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const context = await requireWorkspaceContext();
  return <AppShell context={context}>{children}</AppShell>;
}
