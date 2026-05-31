import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "Healthcare Messages" };

export default function HealthcareMessagesPage() {
  return (
    <ModuleDataPage
      title="Healthcare Messages"
      subtitle="Secure healthcare channel threads with RLS-protected workspace access."
      table="message_threads"
      titleField="subject"
      fields={[
        { key: "status", label: "Status", type: "status" },
        { key: "priority", label: "Priority", type: "badge" },
        { key: "unread_count", label: "Unread" },
        { key: "last_message_at", label: "Last message", type: "datetime" },
      ]}
      filters={[{ column: "channel_type", value: "healthcare" }]}
      orderBy="last_message_at"
      emptyTitle="No healthcare message threads"
      emptyDescription="Healthcare channel conversations will appear here when configured and received."
      backHref="/app/messages"
    />
  );
}
