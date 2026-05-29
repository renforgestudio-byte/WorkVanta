import { redirect } from "next/navigation";

// Alias: /app/dashboard → the active-workspace dashboard resolver at /app.
export default function AppDashboardAlias() {
  redirect("/app");
}
