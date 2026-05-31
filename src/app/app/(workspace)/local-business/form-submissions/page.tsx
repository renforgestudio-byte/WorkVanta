import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "Form Submissions" };

export default function FormSubmissionsPage() {
  return (
    <ModuleDataPage
      title="Form Submissions"
      subtitle="Survey and form response records stored in Supabase."
      table="survey_responses"
      titleField="respondent_email"
      fields={[
        { key: "survey_id", label: "Survey" },
        { key: "created_at", label: "Submitted", type: "datetime" },
      ]}
      emptyTitle="No form submissions yet"
      emptyDescription="Published forms and surveys will populate this submissions view."
      backHref="/app/local-business/forms"
    />
  );
}
