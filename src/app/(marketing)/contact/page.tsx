import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import { ArrowRight, CheckCircle2, Clock3, ShieldCheck, Sparkles } from "lucide-react";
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
      <ContactShell>
        <ContactFallback message="Database not configured. Email hello@workvanta.com and we will route the conversation manually." />
      </ContactShell>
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
    <ContactShell>
      {fields.length > 0 ? (
        <div className="rounded-lg border border-brand-border bg-white p-6 shadow-card">
          <PublicContactForm
            slug="contact"
            fields={fields}
            successMessage={form?.success_message ?? undefined}
          />
        </div>
      ) : (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-900">
          <p>
            The public contact form is not yet configured. Email us at{" "}
            <a className="font-medium underline" href="mailto:hello@workvanta.com">
              hello@workvanta.com
            </a>
            .
          </p>
        </div>
      )}
    </ContactShell>
  );
}

function ContactShell({ children }: { children: ReactNode }) {
  return (
    <div className="bg-[linear-gradient(180deg,#F8FAFC_0%,#FFFFFF_48%,#F8FAFC_100%)]">
      <section className="container grid gap-10 py-16 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:py-20">
        <div>
          <div className="section-eyebrow">Contact</div>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight text-brand-deep md:text-5xl">
            Build the right WorkVanta workspace with a human.
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-8 text-brand-muted">
            Tell us about your service business, current tools, and the workflows
            that are slowing conversion. We will route you to the best next step.
          </p>
          <div className="mt-7 grid gap-3">
            {CONTACT_POINTS.map((point) => {
              const Icon = point.icon;
              return (
                <div key={point.title} className="flex gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-brand-blue">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-semibold text-brand-deep">{point.title}</h2>
                    <p className="mt-1 text-sm leading-6 text-brand-muted">{point.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-7 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-card">
            <Image
              src="/assets/pages/contact/sleek-saas-contact-us-page-design.webp"
              alt="WorkVanta contact and sales handoff preview"
              width={900}
              height={520}
              className="aspect-[16/7] w-full object-cover"
            />
          </div>
        </div>
        <div className="lg:sticky lg:top-24">
          {children}
        </div>
      </section>
    </div>
  );
}

function ContactFallback({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-brand-border bg-white p-6 shadow-card">
      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-violet-50 text-brand-violet">
        <Sparkles className="h-5 w-5" />
      </div>
      <h2 className="text-xl font-semibold text-brand-deep">Contact form unavailable</h2>
      <p className="mt-2 text-sm leading-6 text-brand-muted">{message}</p>
      <a href="mailto:hello@workvanta.com" className="btn-primary mt-5 h-11 px-5">
        Email hello@workvanta.com
        <ArrowRight className="h-4 w-4" />
      </a>
    </div>
  );
}

const CONTACT_POINTS = [
  {
    icon: CheckCircle2,
    title: "Fit check",
    body: "Confirm which modules and vertical workflows matter first.",
  },
  {
    icon: Clock3,
    title: "One business day",
    body: "We aim to reply with the right next step within a business day.",
  },
  {
    icon: ShieldCheck,
    title: "Setup clarity",
    body: "We will call out billing, integration, AI, and data setup requirements.",
  },
];
