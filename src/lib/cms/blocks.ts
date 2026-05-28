// WorkVanta V8 §8.1 — typed CMS block library.
//
// Every public page is a sequence of typed blocks. Each block has a Zod
// schema so the admin form can validate input before saving, the renderer
// can trust the shape at runtime, and the JSON column stays clean.
//
// To add a new block type: define its content schema, add it to the union,
// add the spec to BLOCK_SPECS, add the renderer case in
// cms-page-renderer.tsx, and add the editor case in cms-block-editor.tsx.

import { z } from "zod";

// Shared sub-shapes ---------------------------------------------------------

const CtaSchema = z.object({
  label: z.string().min(1).max(60),
  href: z.string().min(1).max(500),
});

const ImageSchema = z.object({
  url: z.string().url().max(1000),
  alt: z.string().max(200).optional().default(""),
});

// Per-block content schemas -------------------------------------------------

export const HeroSchema = z.object({
  eyebrow: z.string().max(80).optional().default(""),
  title: z.string().min(1).max(200),
  body: z.string().max(1000).optional().default(""),
  primary_cta: CtaSchema.optional().nullable(),
  secondary_cta: CtaSchema.optional().nullable(),
  media: ImageSchema.optional().nullable(),
});

export const FeatureGridSchema = z.object({
  title: z.string().max(160).optional().default(""),
  subtitle: z.string().max(300).optional().default(""),
  columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).default(3),
  items: z
    .array(
      z.object({
        icon_key: z.string().max(40).optional().default("Sparkles"),
        title: z.string().min(1).max(120),
        description: z.string().max(400).optional().default(""),
        href: z.string().max(500).optional().nullable(),
      })
    )
    .max(12)
    .default([]),
});

export const PricingTableSchema = z.object({
  title: z.string().max(160).optional().default(""),
  subtitle: z.string().max(300).optional().default(""),
  // Empty = render all published plans in sort_order. Otherwise filter to slugs.
  plan_slugs: z.array(z.string().max(40)).max(8).default([]),
  show_annual_toggle: z.boolean().default(true),
});

export const TestimonialGridSchema = z.object({
  title: z.string().max(160).optional().default(""),
  subtitle: z.string().max(300).optional().default(""),
  // Empty = render all published testimonials in sort_order. Otherwise filter.
  testimonial_ids: z.array(z.string().uuid()).max(12).default([]),
  industry_filter: z.string().max(40).optional().default(""),
  layout: z.enum(["grid", "carousel"]).default("grid"),
});

export const FaqAccordionSchema = z.object({
  title: z.string().max(160).optional().default(""),
  // Optional category filter (matches faqs.category). Empty = all.
  category: z.string().max(40).optional().default(""),
  // Optional explicit ID list (overrides category if non-empty).
  faq_ids: z.array(z.string().uuid()).max(20).default([]),
});

export const CtaSectionSchema = z.object({
  title: z.string().min(1).max(200),
  body: z.string().max(600).optional().default(""),
  primary_cta: CtaSchema,
  secondary_cta: CtaSchema.optional().nullable(),
  tone: z.enum(["brand", "neutral", "dark"]).default("brand"),
});

export const IndustryCardsSchema = z.object({
  title: z.string().max(160).optional().default(""),
  subtitle: z.string().max(300).optional().default(""),
  // Empty = render all published industries in sort_order.
  industry_keys: z.array(z.string().max(40)).max(8).default([]),
});

export const LogoCloudSchema = z.object({
  title: z.string().max(160).optional().default(""),
  subtitle: z.string().max(300).optional().default(""),
  logos: z
    .array(
      z.object({
        label: z.string().min(1).max(80),
        image_url: z.string().url().max(1000),
        href: z.string().max(500).optional().nullable(),
      })
    )
    .max(12)
    .default([]),
});

export const UpdateCardsSchema = z.object({
  title: z.string().max(160).optional().default(""),
  limit: z.number().int().min(1).max(12).default(3),
  category: z.string().max(40).optional().default(""),
});

export const StatsSchema = z.object({
  title: z.string().max(160).optional().default(""),
  items: z
    .array(
      z.object({
        value: z.string().min(1).max(40),
        suffix: z.string().max(20).optional().default(""),
        label: z.string().min(1).max(120),
      })
    )
    .max(8)
    .default([]),
});

export const ContactFormSchema = z.object({
  title: z.string().max(160).optional().default(""),
  body: z.string().max(600).optional().default(""),
  // Slug of a record in the `forms` table (Phase 1 migration 0017).
  form_slug: z.string().min(1).max(120),
  success_message: z
    .string()
    .max(400)
    .optional()
    .default("Thanks — we'll be in touch shortly."),
});

// Heading / rich-text blocks the previous renderer already supported.
// Keep them in the union for backward compatibility with the existing seed
// data (migration 0012 inserts a hero block on /home).
export const HeadingSchema = z.object({
  title: z.string().min(1).max(200),
  level: z.union([z.literal(2), z.literal(3), z.literal(4)]).default(2),
});

export const RichTextSchema = z.object({
  body: z.string().max(20000),
});

// Discriminated union ------------------------------------------------------

export const CmsBlockSchema = z.discriminatedUnion("type", [
  z.object({
    id: z.string().min(1),
    type: z.literal("hero"),
    content: HeroSchema,
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal("feature_grid"),
    content: FeatureGridSchema,
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal("pricing_table"),
    content: PricingTableSchema,
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal("testimonial_grid"),
    content: TestimonialGridSchema,
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal("faq_accordion"),
    content: FaqAccordionSchema,
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal("cta_section"),
    content: CtaSectionSchema,
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal("industry_cards"),
    content: IndustryCardsSchema,
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal("logo_cloud"),
    content: LogoCloudSchema,
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal("update_cards"),
    content: UpdateCardsSchema,
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal("stats"),
    content: StatsSchema,
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal("contact_form"),
    content: ContactFormSchema,
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal("heading"),
    content: HeadingSchema,
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal("rich_text"),
    content: RichTextSchema,
  }),
]);

export type CmsBlock = z.infer<typeof CmsBlockSchema>;
export type CmsBlockType = CmsBlock["type"];

// Block spec registry -------------------------------------------------------
//
// Used by the editor's "add block" picker and to seed empty content when a
// new block is added. Keep `default_content` minimal but valid so the form
// renders without throwing on first paint.

export interface BlockSpec {
  type: CmsBlockType;
  label: string;
  description: string;
  /** Returns an empty-but-parseable content object for this block type. */
  defaultContent: () => unknown;
}

export const BLOCK_SPECS: BlockSpec[] = [
  {
    type: "hero",
    label: "Hero",
    description: "Top-of-page eyebrow + title + body + CTAs.",
    defaultContent: () => ({
      eyebrow: "",
      title: "New hero",
      body: "",
      primary_cta: null,
      secondary_cta: null,
      media: null,
    }),
  },
  {
    type: "feature_grid",
    label: "Feature grid",
    description: "2/3/4-column grid of feature cards.",
    defaultContent: () => ({
      title: "",
      subtitle: "",
      columns: 3,
      items: [],
    }),
  },
  {
    type: "pricing_table",
    label: "Pricing table",
    description: "Renders pricing_plans rows. Leave plan_slugs empty for all.",
    defaultContent: () => ({
      title: "",
      subtitle: "",
      plan_slugs: [],
      show_annual_toggle: true,
    }),
  },
  {
    type: "testimonial_grid",
    label: "Testimonial grid",
    description: "Renders testimonials rows. Filter by industry or pick IDs.",
    defaultContent: () => ({
      title: "",
      subtitle: "",
      testimonial_ids: [],
      industry_filter: "",
      layout: "grid",
    }),
  },
  {
    type: "faq_accordion",
    label: "FAQ accordion",
    description: "Renders faqs rows. Filter by category or pick IDs.",
    defaultContent: () => ({ title: "", category: "", faq_ids: [] }),
  },
  {
    type: "cta_section",
    label: "CTA section",
    description: "Conversion block with primary + optional secondary CTA.",
    defaultContent: () => ({
      title: "Ready to get started?",
      body: "",
      primary_cta: { label: "Start free", href: "/signup" },
      secondary_cta: null,
      tone: "brand",
    }),
  },
  {
    type: "industry_cards",
    label: "Industry cards",
    description: "Renders industry_solutions rows. Empty = all.",
    defaultContent: () => ({ title: "", subtitle: "", industry_keys: [] }),
  },
  {
    type: "logo_cloud",
    label: "Logo cloud",
    description: "Customer / partner logo strip. PNG/WebP only.",
    defaultContent: () => ({ title: "", subtitle: "", logos: [] }),
  },
  {
    type: "update_cards",
    label: "Updates cards",
    description: "Latest N rows from platform_updates.",
    defaultContent: () => ({ title: "Latest updates", limit: 3, category: "" }),
  },
  {
    type: "stats",
    label: "Stats row",
    description: "Headline numbers with labels.",
    defaultContent: () => ({ title: "", items: [] }),
  },
  {
    type: "contact_form",
    label: "Contact form",
    description: "Embeds a record from the `forms` table by slug.",
    defaultContent: () => ({
      title: "",
      body: "",
      form_slug: "",
      success_message: "Thanks — we'll be in touch shortly.",
    }),
  },
  {
    type: "heading",
    label: "Heading",
    description: "Section heading (h2/h3/h4).",
    defaultContent: () => ({ title: "Heading", level: 2 }),
  },
  {
    type: "rich_text",
    label: "Rich text",
    description: "Plain paragraph(s). Newlines preserved.",
    defaultContent: () => ({ body: "" }),
  },
];

export function getBlockSpec(type: CmsBlockType): BlockSpec | undefined {
  return BLOCK_SPECS.find((s) => s.type === type);
}

// Parsing helpers ----------------------------------------------------------

/**
 * Parse the raw `sections_json` column into a typed block list. Invalid
 * blocks are dropped (logged) so a malformed seed row never bricks a page.
 */
export function parseBlocks(raw: unknown): CmsBlock[] {
  if (!Array.isArray(raw)) return [];
  const out: CmsBlock[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    // Tolerate legacy rows that have `type` + `content` but no `id`.
    const candidate =
      "id" in (item as Record<string, unknown>)
        ? item
        : { id: cryptoRandomId(), ...(item as Record<string, unknown>) };
    const parsed = CmsBlockSchema.safeParse(candidate);
    if (parsed.success) out.push(parsed.data);
  }
  return out;
}

/**
 * Validate every block before write. Returns either a typed list or a list of
 * per-block error summaries (block index + Zod issues).
 */
export function validateBlocks(
  raw: unknown
):
  | { ok: true; blocks: CmsBlock[] }
  | { ok: false; errors: { index: number; message: string }[] } {
  if (!Array.isArray(raw)) return { ok: false, errors: [{ index: -1, message: "Expected an array of blocks" }] };
  const errors: { index: number; message: string }[] = [];
  const blocks: CmsBlock[] = [];
  raw.forEach((item, i) => {
    const parsed = CmsBlockSchema.safeParse(item);
    if (parsed.success) blocks.push(parsed.data);
    else
      errors.push({
        index: i,
        message: parsed.error.issues
          .map((iss) => `${iss.path.join(".") || "(root)"}: ${iss.message}`)
          .join("; "),
      });
  });
  return errors.length === 0 ? { ok: true, blocks } : { ok: false, errors };
}

function cryptoRandomId(): string {
  // crypto.randomUUID is available in both Node 18+ and modern browsers.
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `blk_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

export const newBlockId = cryptoRandomId;
