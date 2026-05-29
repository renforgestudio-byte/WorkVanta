import { redirect } from "next/navigation";

// Alias: /dashboard → the active-workspace dashboard resolver at /app.
export default function DashboardAlias() {
  redirect("/app");
}
