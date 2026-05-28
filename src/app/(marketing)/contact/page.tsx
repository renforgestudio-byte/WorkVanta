import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedCmsPage } from "@/lib/cms";
import { CmsPageRenderer } from "@/components/cms/cms-page-renderer";
import { createServerClient, supabaseConfigured } from "@/lib/supabase/server";
import {
  PublicContactForm,
  type PublicFormField,
} from "@/components/cms/contact-form-public";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedCmsPage("contact");
  return {
    title: page?.seo_title ?? page?.title ?? "Contact us",
    description:
      page?.seo_description ?? "Talk to the WorkVanta team about your setup.",
  };
}

/**
 * Contact page. Prefers a published CMS `contact` page (which can embed a
 * `contact_form` block targeting any published form). Falls back to a
 * built-in default that targets `forms.slug = 'contact'` when present,
 * otherwise an honest email mailto.
 */
export default async function ContactPage() {
  const page = await getPublishedCmsPage("contact");
  if (page) return <CmsPageRenderer page={page} />;

  if (!supabaseConfigured()) {
    return (
      <div className="container max-w-2xl py-20">
        <h1 className="text-4xl font-semibold text-brand-deep">Contact us</h1>
        <p className="mt-4 text-brand-muted">
          Database not configured. Email{" "}
          <a className="text-brand-blue" href="mailto:hello@workvanta.com">
            hello@workvanta.com
          </a>
          .
        </p>
      </div>
    );
  }

  const supabase = await createServerClient();
  const { data: formRow } = await supabase
    .from("forms")
    .select("id, name, description, success_message, status, visibility")
    .eq("slug", "contact")
    .maybeSingle();
  const form = formRow as {
    id: string;
    name: string;
    description: string | null;
    success_message: string | null;
    status: string;
    visibility: string;
  } | null;

  let fields: PublicFormField[] = [];
  if (
    form &&
    form.status === "published" &&
    (form.visibility === "public" || form.visibility === "password_protected")
  ) {
    const { data: fieldRows } = await supabase
      .from("form_fields")
      .select(
        "key, label, help_text, field_type, required, options_json, default_value"
      )
      .eq("form_id", form.id)
      .order("position", { ascending: true });
    fields = ((fieldRows ?? []) as Array<{
      key: string;
      label: string;
      help_text: string | null;
      field_type: string;
      required: boolean;
      options_json: unknown[] | null;
      default_value: string | null;
    }>).map((f) => ({
      key: f.key,
      label: f.label,
      help_text: f.help_text,
      field_type: f.field_type,
      required: f.required,
      options_json: f.options_json ?? [],
      default_value: f.default_value,
    }));
  }

  return (
    <div className="container max-w-2xl py-20">
      <h1 className="text-4xl font-semibold text-brand-deep">Contact us</h1>
      <p className="mt-3 text-brand-muted">
        Tell us about your workspace setup and we&apos;ll get back within a
        business day.
      </p>

      {fields.length > 0 ? (
        <div className="mt-8 rounded-2xl border border-brand-border bg-white p-6">
          <PublicContactForm
            slug="contact"
            fields={fields}
            successMessage={form?.success_message ?? undefined}
          />
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <p>
            The public contact form is not yet configured. Create a form with
            slug <code>contact</code> in the Forms admin and publish it, or
            email us at{" "}
            <a className="font-medium underline" href="mailto:hello@workvanta.com">
              hello@workvanta.com
            </a>
            .
          </p>
          <p className="mt-2">
            <Link
              href="/admin/cms/pages"
              className="font-medium underline"
            >
              Edit /contact in CMS →
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
