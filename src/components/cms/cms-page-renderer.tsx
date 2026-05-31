import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import type { CmsPageRow } from "@/lib/cms";
import {
  parseBlocks,
  type CmsBlock,
} from "@/lib/cms/blocks";
import {
  PublicContactForm,
  type PublicFormField,
} from "@/components/cms/contact-form-public";

/**
 * Public-site renderer for a CMS page. Walks the typed block list produced by
 * `parseBlocks` and renders each block with its dedicated component.
 *
 * Some blocks need their own server fetch (pricing_table reads pricing_plans,
 * testimonial_grid reads testimonials, etc.) — those are handled per-case
 * below so the parent doesn't have to know which blocks need data.
 */
export function CmsPageRenderer({ page }: { page: CmsPageRow }) {
  const blocks = parseBlocks(page.sections_json);

  if (blocks.length === 0) {
    return (
      <article className="container max-w-3xl py-20 prose prose-slate">
        <h1>{page.title}</h1>
        <p className="text-brand-muted">
          This page has been published but no content sections have been added
          yet. Visit{" "}
          <Link href="/admin/cms/pages" className="underline">
            /admin/cms/pages
          </Link>{" "}
          to add content.
        </p>
      </article>
    );
  }

  return (
    <article>
      {blocks.map((block) => (
        <RenderBlock key={block.id} block={block} />
      ))}
    </article>
  );
}

function RenderBlock({ block }: { block: CmsBlock }) {
  switch (block.type) {
    case "hero":
      return <HeroBlock content={block.content} />;
    case "feature_grid":
      return <FeatureGridBlock content={block.content} />;
    case "pricing_table":
      return <PricingTableBlock content={block.content} />;
    case "testimonial_grid":
      return <TestimonialGridBlock content={block.content} />;
    case "faq_accordion":
      return <FaqAccordionBlock content={block.content} />;
    case "cta_section":
      return <CtaSectionBlock content={block.content} />;
    case "industry_cards":
      return <IndustryCardsBlock content={block.content} />;
    case "logo_cloud":
      return <LogoCloudBlock content={block.content} />;
    case "update_cards":
      return <UpdateCardsBlock content={block.content} />;
    case "stats":
      return <StatsBlock content={block.content} />;
    case "contact_form":
      return <ContactFormBlock content={block.content} />;
    case "heading": {
      const level = block.content.level;
      const cls = "container max-w-3xl pt-10";
      if (level === 2) return <h2 className={`${cls} text-3xl font-semibold text-brand-deep`}>{block.content.title}</h2>;
      if (level === 3) return <h3 className={`${cls} text-2xl font-semibold text-brand-deep`}>{block.content.title}</h3>;
      return <h4 className={`${cls} text-xl font-semibold text-brand-deep`}>{block.content.title}</h4>;
    }
    case "rich_text":
      return (
        <div className="container max-w-3xl py-6">
          <p className="whitespace-pre-line text-base text-brand-ink">
            {block.content.body}
          </p>
        </div>
      );
  }
}

// --- Hero ----------------------------------------------------------------

import type {
  HeroSchema as HS,
  FeatureGridSchema as FGS,
  PricingTableSchema as PTS,
  TestimonialGridSchema as TGS,
  FaqAccordionSchema as FAS,
  CtaSectionSchema as CSS,
  IndustryCardsSchema as ICS,
  LogoCloudSchema as LCS,
  UpdateCardsSchema as UCS,
  StatsSchema as SS,
  ContactFormSchema as CFS,
} from "@/lib/cms/blocks";
import { z } from "zod";

function HeroBlock({ content }: { content: z.infer<typeof HS> }) {
  return (
    <section className="bg-gradient-to-b from-white to-blue-50/50 py-20">
      <div className="container max-w-5xl text-center">
        {content.eyebrow ? (
          <div className="mb-3 inline-flex items-center rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-violet ring-1 ring-violet-200">
            {content.eyebrow}
          </div>
        ) : null}
        <h1 className="text-balance text-4xl font-semibold leading-tight text-brand-deep sm:text-5xl">
          {content.title}
        </h1>
        {content.body ? (
          <p className="mx-auto mt-4 max-w-2xl text-pretty text-lg text-brand-muted">
            {content.body}
          </p>
        ) : null}
        {content.primary_cta || content.secondary_cta ? (
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {content.primary_cta ? (
              <Link href={content.primary_cta.href} className="btn-primary h-11 px-5 text-sm">
                {content.primary_cta.label}
              </Link>
            ) : null}
            {content.secondary_cta ? (
              <Link href={content.secondary_cta.href} className="btn-secondary h-11 px-5 text-sm">
                {content.secondary_cta.label}
              </Link>
            ) : null}
          </div>
        ) : null}
        {content.media ? (
          // Hero media: prefer PNG/WebP. SVG allowed only when sourced per
          // Phase 2 SVG policy (custom in-house illustration or official
          // brand-kit asset). Never an AI-generated vendor logo.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={content.media.url}
            alt={content.media.alt ?? ""}
            className="mx-auto mt-10 w-full max-w-4xl rounded-2xl border border-brand-border shadow-elevated"
          />
        ) : null}
      </div>
    </section>
  );
}

// --- Feature grid --------------------------------------------------------

function FeatureGridBlock({ content }: { content: z.infer<typeof FGS> }) {
  const cols =
    content.columns === 2
      ? "sm:grid-cols-2"
      : content.columns === 4
        ? "sm:grid-cols-2 lg:grid-cols-4"
        : "sm:grid-cols-2 lg:grid-cols-3";
  return (
    <section className="container max-w-6xl py-16">
      {content.title ? (
        <h2 className="text-center text-3xl font-semibold text-brand-deep">{content.title}</h2>
      ) : null}
      {content.subtitle ? (
        <p className="mx-auto mt-2 max-w-2xl text-center text-brand-muted">{content.subtitle}</p>
      ) : null}
      <div className={`mt-10 grid grid-cols-1 gap-5 ${cols}`}>
        {content.items.map((it, i) => {
          const card = (
            <div className="card h-full p-5">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-brand-violet">
                {it.icon_key}
              </div>
              <div className="text-base font-semibold text-brand-deep">{it.title}</div>
              {it.description ? (
                <p className="mt-1 text-sm text-brand-muted">{it.description}</p>
              ) : null}
            </div>
          );
          return it.href ? (
            <Link key={i} href={it.href} className="block">
              {card}
            </Link>
          ) : (
            <div key={i}>{card}</div>
          );
        })}
      </div>
    </section>
  );
}

// --- Pricing table (server fetch) ---------------------------------------

async function PricingTableBlock({ content }: { content: z.infer<typeof PTS> }) {
  const supabase = await createServerClient();
  let q = supabase
    .from("pricing_plans")
    .select(
      "id, slug, name, tagline, monthly_price, annual_price, seat_limit, features_json, is_featured, is_enterprise, sort_order, status"
    )
    .eq("status", "published")
    .order("sort_order", { ascending: true });
  if (content.plan_slugs.length > 0) q = q.in("slug", content.plan_slugs);
  const { data } = await q;
  const plans = (data ?? []) as Array<{
    id: string;
    slug: string;
    name: string;
    tagline: string | null;
    monthly_price: number | null;
    annual_price: number | null;
    seat_limit: number | null;
    features_json: string[] | null;
    is_featured: boolean | null;
    is_enterprise: boolean | null;
  }>;

  if (plans.length === 0) {
    return (
      <section className="container max-w-3xl py-16 text-center text-brand-muted">
        No published pricing plans yet.
      </section>
    );
  }

  return (
    <section className="container max-w-6xl py-16">
      {content.title ? (
        <h2 className="text-center text-3xl font-semibold text-brand-deep">{content.title}</h2>
      ) : null}
      {content.subtitle ? (
        <p className="mx-auto mt-2 max-w-2xl text-center text-brand-muted">{content.subtitle}</p>
      ) : null}
      <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-3">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={`card flex flex-col gap-3 p-6 ${plan.is_featured ? "ring-2 ring-brand-violet" : ""}`}
          >
            {plan.is_featured ? (
              <div className="self-start rounded-full bg-violet-50 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-brand-violet">
                Most popular
              </div>
            ) : null}
            <div>
              <div className="text-xl font-semibold text-brand-deep">{plan.name}</div>
              {plan.tagline ? (
                <div className="mt-1 text-sm text-brand-muted">{plan.tagline}</div>
              ) : null}
            </div>
            <div className="text-3xl font-semibold text-brand-deep">
              {plan.is_enterprise || plan.monthly_price === null
                ? "Custom"
                : `$${Math.round((plan.monthly_price ?? 0) / 100)}`}
              {!plan.is_enterprise && plan.monthly_price !== null ? (
                <span className="ml-1 text-sm font-normal text-brand-muted">/mo</span>
              ) : null}
            </div>
            {plan.seat_limit !== null ? (
              <div className="text-xs text-brand-muted">
                {plan.seat_limit} {plan.seat_limit === 1 ? "seat" : "seats"} included
              </div>
            ) : null}
            <ul className="mt-2 space-y-1.5 text-sm text-brand-ink">
              {(plan.features_json ?? []).map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-violet" />
                  <span className="capitalize">{f.replace(/_/g, " ")}</span>
                </li>
              ))}
            </ul>
            <Link
              href={plan.is_enterprise ? "/contact" : "/signup"}
              className={`mt-auto h-10 rounded-lg text-sm font-medium ${plan.is_featured ? "btn-primary" : "btn-secondary"} flex items-center justify-center`}
            >
              {plan.is_enterprise ? "Contact sales" : "Start free"}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}

// --- Testimonial grid (server fetch) ------------------------------------

async function TestimonialGridBlock({ content }: { content: z.infer<typeof TGS> }) {
  const supabase = await createServerClient();
  let q = supabase
    .from("testimonials")
    .select("id, name, title, company, quote, avatar_url, logo_url, industry, sort_order")
    .eq("status", "published")
    .order("sort_order", { ascending: true });
  if (content.testimonial_ids.length > 0)
    q = q.in("id", content.testimonial_ids);
  else if (content.industry_filter)
    q = q.eq("industry", content.industry_filter);
  const { data } = await q;
  const rows = (data ?? []) as Array<{
    id: string;
    name: string;
    title: string | null;
    company: string | null;
    quote: string;
    avatar_url: string | null;
  }>;
  if (rows.length === 0) {
    return (
      <section className="container max-w-3xl py-16 text-center text-brand-muted">
        No published testimonials yet.
      </section>
    );
  }
  return (
    <section className="container max-w-6xl py-16">
      {content.title ? (
        <h2 className="text-center text-3xl font-semibold text-brand-deep">{content.title}</h2>
      ) : null}
      <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {rows.map((r) => (
          <figure key={r.id} className="card p-6">
            <blockquote className="text-base text-brand-ink">&ldquo;{r.quote}&rdquo;</blockquote>
            <figcaption className="mt-4 text-sm">
              <div className="font-semibold text-brand-deep">{r.name}</div>
              {r.title || r.company ? (
                <div className="text-brand-muted">
                  {[r.title, r.company].filter(Boolean).join(" · ")}
                </div>
              ) : null}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

// --- FAQ accordion (server fetch) ---------------------------------------

async function FaqAccordionBlock({ content }: { content: z.infer<typeof FAS> }) {
  const supabase = await createServerClient();
  let q = supabase
    .from("faqs")
    .select("id, category, question, answer, sort_order")
    .eq("status", "published")
    .order("sort_order", { ascending: true });
  if (content.faq_ids.length > 0) q = q.in("id", content.faq_ids);
  else if (content.category) q = q.eq("category", content.category);
  const { data } = await q;
  const rows = (data ?? []) as Array<{
    id: string;
    question: string;
    answer: string;
  }>;
  if (rows.length === 0) {
    return (
      <section className="container max-w-3xl py-16 text-center text-brand-muted">
        No published FAQs yet.
      </section>
    );
  }
  return (
    <section className="container max-w-3xl py-16">
      {content.title ? (
        <h2 className="text-center text-3xl font-semibold text-brand-deep">{content.title}</h2>
      ) : null}
      <div className="mt-8 space-y-2">
        {rows.map((r) => (
          <details key={r.id} className="group rounded-xl border border-brand-border bg-brand-surface p-4">
            <summary className="cursor-pointer list-none text-base font-medium text-brand-deep">
              <span className="inline-flex items-center gap-2">
                <span className="text-brand-violet transition-transform group-open:rotate-90">›</span>
                {r.question}
              </span>
            </summary>
            <div className="mt-2 whitespace-pre-line text-sm text-brand-ink">
              {r.answer}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}

// --- CTA section ---------------------------------------------------------

function CtaSectionBlock({ content }: { content: z.infer<typeof CSS> }) {
  const tone =
    content.tone === "dark"
      ? "bg-brand-navy text-white"
      : content.tone === "neutral"
        ? "bg-brand-surface text-brand-deep border border-brand-border"
        : "bg-gradient-to-r from-brand-violet to-brand-blue text-white";
  const subText = content.tone === "neutral" ? "text-brand-muted" : "text-white/85";
  return (
    <section className="container max-w-5xl py-12">
      <div className={`rounded-2xl p-10 text-center shadow-elevated ${tone}`}>
        <h2 className="text-balance text-3xl font-semibold">{content.title}</h2>
        {content.body ? (
          <p className={`mx-auto mt-2 max-w-2xl text-pretty ${subText}`}>{content.body}</p>
        ) : null}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={content.primary_cta.href}
            className={
              content.tone === "neutral"
                ? "btn-primary h-11 px-5 text-sm"
                : "inline-flex h-11 items-center justify-center rounded-lg bg-brand-surface px-5 text-sm font-medium text-brand-deep hover:bg-slate-100"
            }
          >
            {content.primary_cta.label}
          </Link>
          {content.secondary_cta ? (
            <Link
              href={content.secondary_cta.href}
              className={
                content.tone === "neutral"
                  ? "btn-secondary h-11 px-5 text-sm"
                  : "inline-flex h-11 items-center justify-center rounded-lg border border-white/30 px-5 text-sm font-medium text-white hover:bg-white/10"
              }
            >
              {content.secondary_cta.label}
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}

// --- Industry cards (server fetch) --------------------------------------

async function IndustryCardsBlock({ content }: { content: z.infer<typeof ICS> }) {
  const supabase = await createServerClient();
  let q = supabase
    .from("industry_solutions")
    .select("industry_key, title, tagline, sort_order")
    .eq("status", "published")
    .order("sort_order", { ascending: true });
  if (content.industry_keys.length > 0)
    q = q.in("industry_key", content.industry_keys);
  const { data } = await q;
  const rows = (data ?? []) as Array<{
    industry_key: string;
    title: string;
    tagline: string | null;
  }>;
  if (rows.length === 0) {
    return (
      <section className="container max-w-3xl py-16 text-center text-brand-muted">
        No published industry pages yet.
      </section>
    );
  }
  return (
    <section className="container max-w-6xl py-16">
      {content.title ? (
        <h2 className="text-center text-3xl font-semibold text-brand-deep">{content.title}</h2>
      ) : null}
      {content.subtitle ? (
        <p className="mx-auto mt-2 max-w-2xl text-center text-brand-muted">{content.subtitle}</p>
      ) : null}
      <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {rows.map((r) => (
          <Link
            key={r.industry_key}
            href={`/solutions/${r.industry_key.replace(/_/g, "-")}`}
            className="card p-6 transition-colors hover:border-brand-blue/40"
          >
            <div className="text-base font-semibold text-brand-deep">{r.title}</div>
            {r.tagline ? (
              <p className="mt-1 text-sm text-brand-muted">{r.tagline}</p>
            ) : null}
          </Link>
        ))}
      </div>
    </section>
  );
}

// --- Logo cloud ----------------------------------------------------------

function LogoCloudBlock({ content }: { content: z.infer<typeof LCS> }) {
  if (content.logos.length === 0) return null;
  return (
    <section className="container max-w-5xl py-10 text-center">
      {content.title ? (
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
          {content.title}
        </p>
      ) : null}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-6 grayscale">
        {content.logos.map((l, i) => {
          const inner = (
            // Vendor logos must come from the vendor's official brand kit or
            // be user-provided. PNG/WebP preferred; SVG allowed only when the
            // file lives in `integrations/logos/svg-approved/` and is recorded
            // in the manifest with `safe_to_use` reviewed. Never AI-generate.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={l.image_url}
              alt={l.label}
              className="h-7 w-auto object-contain opacity-80"
            />
          );
          return l.href ? (
            <Link key={i} href={l.href} aria-label={l.label}>
              {inner}
            </Link>
          ) : (
            <span key={i} aria-label={l.label}>
              {inner}
            </span>
          );
        })}
      </div>
    </section>
  );
}

// --- Update cards (server fetch) ----------------------------------------

async function UpdateCardsBlock({ content }: { content: z.infer<typeof UCS> }) {
  const supabase = await createServerClient();
  let q = supabase
    .from("platform_updates")
    .select("id, title, summary, published_at, category, slug")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(content.limit);
  if (content.category) q = q.eq("category", content.category);
  const { data } = await q;
  const rows = (data ?? []) as Array<{
    id: string;
    title: string;
    summary: string | null;
    published_at: string | null;
    slug: string | null;
  }>;
  return (
    <section className="container max-w-6xl py-12">
      {content.title ? (
        <h2 className="text-3xl font-semibold text-brand-deep">{content.title}</h2>
      ) : null}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        {rows.length === 0 ? (
          <div className="col-span-full py-6 text-center text-sm text-brand-muted">
            No published updates yet.
          </div>
        ) : (
          rows.map((r) => (
            <article key={r.id} className="card p-5">
              {r.published_at ? (
                <time className="text-xs uppercase tracking-wider text-brand-muted">
                  {new Date(r.published_at).toLocaleDateString()}
                </time>
              ) : null}
              <h3 className="mt-2 text-base font-semibold text-brand-deep">
                {r.title}
              </h3>
              {r.summary ? (
                <p className="mt-1 text-sm text-brand-muted">{r.summary}</p>
              ) : null}
            </article>
          ))
        )}
      </div>
    </section>
  );
}

// --- Stats ---------------------------------------------------------------

function StatsBlock({ content }: { content: z.infer<typeof SS> }) {
  if (content.items.length === 0) return null;
  return (
    <section className="container max-w-5xl py-12">
      {content.title ? (
        <h2 className="text-center text-3xl font-semibold text-brand-deep">{content.title}</h2>
      ) : null}
      <div className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-4">
        {content.items.map((it, i) => (
          <div key={i} className="text-center">
            <div className="text-3xl font-semibold text-brand-deep sm:text-4xl">
              {it.value}
              {it.suffix ? (
                <span className="text-2xl text-brand-violet">{it.suffix}</span>
              ) : null}
            </div>
            <div className="mt-1 text-sm text-brand-muted">{it.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

// --- Contact form (form_slug references Phase 1 `forms` table) ----------

async function ContactFormBlock({ content }: { content: z.infer<typeof CFS> }) {
  const supabase = await createServerClient();
  const { data: formRow } = await supabase
    .from("forms")
    .select("id, name, description, success_message, status, visibility")
    .eq("slug", content.form_slug)
    .maybeSingle();
  const form = formRow as {
    id: string;
    name: string;
    description: string | null;
    success_message: string | null;
    status: string;
    visibility: string;
  } | null;
  const usable =
    form &&
    form.status === "published" &&
    (form.visibility === "public" || form.visibility === "password_protected");

  let fields: PublicFormField[] = [];
  if (usable) {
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
    <section className="container max-w-3xl py-16">
      {content.title ? (
        <h2 className="text-center text-3xl font-semibold text-brand-deep">{content.title}</h2>
      ) : null}
      {content.body ? (
        <p className="mx-auto mt-2 max-w-xl text-center text-brand-muted">{content.body}</p>
      ) : null}
      <div className="mt-8 rounded-2xl border border-brand-border bg-brand-surface p-6">
        {usable && fields.length > 0 ? (
          <PublicContactForm
            slug={content.form_slug}
            fields={fields}
            successMessage={content.success_message ?? form.success_message ?? undefined}
          />
        ) : usable ? (
          <p className="text-sm text-brand-muted">
            Form &ldquo;{form.name}&rdquo; is published but has no fields yet.
            Add fields from the admin Forms module.
          </p>
        ) : (
          <p className="text-sm text-brand-muted">
            No published form found for slug &ldquo;{content.form_slug}&rdquo;.
            Create one in the Forms admin and publish it before linking it here.
          </p>
        )}
      </div>
    </section>
  );
}
