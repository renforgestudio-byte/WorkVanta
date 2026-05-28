import { redirect } from "next/navigation";

// Integrations are managed at the top-level /app/integrations hub. This
// settings route redirects there so the V8 settings URL works.
export default function SettingsIntegrationsRedirect() {
  redirect("/app/integrations");
}
