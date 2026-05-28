import { redirect } from "next/navigation";

// Spec canonicalizes Profile Security under /app/profile/security.
// This route exists only to redirect legacy links.
export default function SecurityRedirect() {
  redirect("/app/profile/security");
}
