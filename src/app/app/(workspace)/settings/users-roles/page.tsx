import { redirect } from "next/navigation";

// "Users & Roles" lives at /app/settings/team. This route keeps the V8 spec
// URL working by redirecting to the canonical team page.
export default function UsersRolesRedirect() {
  redirect("/app/settings/team");
}
