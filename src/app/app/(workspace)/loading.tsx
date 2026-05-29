import { DashboardLoadingState } from "@/components/auth/auth-states";

// Suspense fallback for workspace routes — renders inside the app shell while
// server data (session, workspace, permissions) resolves.
export default function WorkspaceLoading() {
  return <DashboardLoadingState />;
}
