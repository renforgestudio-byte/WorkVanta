"use client";

import { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Copy,
  GripVertical,
  Plus,
  Trash2,
} from "lucide-react";
import {
  BLOCK_SPECS,
  type CmsBlock,
  type CmsBlockType,
  getBlockSpec,
  newBlockId,
  parseBlocks,
} from "@/lib/cms/blocks";
import { CmsMediaPicker } from "@/components/admin/cms-media-picker";

interface Props {
  /** Hidden form input name the parent <form> reads on submit. */
  name?: string;
  /** Initial blocks (parsed from `sections_json`). */
  initial: unknown;
}

/**
 * URL: rendered inside the standard CMS page edit form. Owns local state for
 * the typed block list; serializes to a hidden input named `sections_json`
 * that `upsertCmsPage` reads via `parseSections`.
 *
 * Editors per block type are intentionally compact — they target the 80%
 * case (text fields + simple selects). Power users can still flip to the
 * "Raw JSON" view to tweak shapes the editor doesn't surface.
 */
export function CmsBlockEditor({ name = "sections_json", initial }: Props) {
  const [blocks, setBlocks] = useState<CmsBlock[]>(() => parseBlocks(initial));
  const [openId, setOpenId] = useState<string | null>(() => blocks[0]?.id ?? null);
  const [showRaw, setShowRaw] = useState(false);

  const serialized = useMemo(() => JSON.stringify(blocks, null, 2), [blocks]);

  function addBlock(type: CmsBlockType) {
    const spec = getBlockSpec(type);
    if (!spec) return;
    const id = newBlockId();
    setBlocks((prev) => [
      ...prev,
      { id, type, content: spec.defaultContent() } as CmsBlock,
    ]);
    setOpenId(id);
  }

  function removeBlock(id: string) {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  }

  function duplicateBlock(id: string) {
    setBlocks((prev) => {
      const idx = prev.findIndex((b) => b.id === id);
      if (idx === -1) return prev;
      const copy = {
        ...prev[idx],
        id: newBlockId(),
        content: structuredClone(prev[idx].content),
      } as CmsBlock;
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
  }

  function moveBlock(id: string, direction: -1 | 1) {
    setBlocks((prev) => {
      const idx = prev.findIndex((b) => b.id === id);
      if (idx === -1) return prev;
      const target = idx + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }

  function updateBlock(id: string, patch: unknown) {
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === id ? ({ ...b, content: { ...(b.content as object), ...(patch as object) } } as CmsBlock) : b
      )
    );
  }

  function applyRaw(value: string) {
    try {
      const parsed = JSON.parse(value);
      const next = parseBlocks(parsed);
      setBlocks(next);
    } catch {
      // ignore — invalid JSON keeps current state until user fixes it
    }
  }

  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={serialized} readOnly />

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-border bg-brand-subtle px-3 py-2">
        <div className="text-xs font-medium text-brand-muted">
          {blocks.length} block{blocks.length === 1 ? "" : "s"} —
          drag with the handle, or use the arrows to reorder.
        </div>
        <div className="flex items-center gap-2">
          <BlockPicker onPick={addBlock} />
          <button
            type="button"
            onClick={() => setShowRaw((v) => !v)}
            className="rounded-md border border-brand-border bg-brand-surface px-2 py-1 text-xs text-brand-ink hover:bg-slate-100"
          >
            {showRaw ? "Hide raw JSON" : "Show raw JSON"}
          </button>
        </div>
      </div>

      {blocks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-brand-border bg-brand-surface p-8 text-center text-sm text-brand-muted">
          No blocks yet. Use &ldquo;Add block&rdquo; above to start composing
          this page.
        </div>
      ) : (
        <ul className="space-y-2">
          {blocks.map((block) => {
            const spec = getBlockSpec(block.type);
            const open = openId === block.id;
            return (
              <li
                key={block.id}
                className="overflow-hidden rounded-xl border border-brand-border bg-brand-surface"
              >
                <div className="flex items-center gap-2 border-b border-brand-border bg-brand-subtle px-3 py-2">
                  <GripVertical className="h-4 w-4 text-brand-muted" aria-hidden />
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : block.id)}
                    className="flex-1 text-left"
                  >
                    <div className="text-sm font-medium text-brand-deep">
                      {spec?.label ?? block.type}
                    </div>
                    <div className="text-xs text-brand-muted">
                      {spec?.description ?? block.type}
                    </div>
                  </button>
                  <div className="flex items-center gap-1">
                    <IconBtn
                      onClick={() => moveBlock(block.id, -1)}
                      label="Move up"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </IconBtn>
                    <IconBtn
                      onClick={() => moveBlock(block.id, 1)}
                      label="Move down"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </IconBtn>
                    <IconBtn
                      onClick={() => duplicateBlock(block.id)}
                      label="Duplicate"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </IconBtn>
                    <IconBtn
                      onClick={() => removeBlock(block.id)}
                      label="Delete"
                      destructive
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconBtn>
                  </div>
                </div>
                {open ? (
                  <div className="p-4">
                    <BlockEditorFields
                      block={block}
                      onChange={(patch) => updateBlock(block.id, patch)}
                    />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {showRaw ? (
        <div>
          <label className="text-xs font-medium text-brand-muted">
            Raw JSON (advanced)
          </label>
          <textarea
            value={serialized}
            onChange={(e) => applyRaw(e.target.value)}
            rows={12}
            className="mt-1 w-full rounded-lg border border-brand-border bg-slate-950 p-3 font-mono text-[12px] text-emerald-200"
          />
          <p className="mt-1 text-xs text-brand-muted">
            Pasting invalid JSON is ignored — fix it and the editor re-syncs.
          </p>
        </div>
      ) : null}
    </div>
  );
}

function IconBtn({
  onClick,
  children,
  label,
  destructive,
}: {
  onClick: () => void;
  children: React.ReactNode;
  label: string;
  destructive?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={
        destructive
          ? "inline-flex h-7 w-7 items-center justify-center rounded-md text-red-700 hover:bg-red-50"
          : "inline-flex h-7 w-7 items-center justify-center rounded-md text-brand-muted hover:bg-slate-200 hover:text-brand-ink"
      }
    >
      {children}
    </button>
  );
}

function BlockPicker({ onPick }: { onPick: (t: CmsBlockType) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 items-center gap-1 rounded-md bg-brand-violet px-2.5 text-xs font-medium text-white hover:opacity-95"
      >
        <Plus className="h-3.5 w-3.5" /> Add block
      </button>
      {open ? (
        <>
          <button
            type="button"
            aria-label="Close picker"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-10 cursor-default"
          />
          <div className="absolute right-0 z-20 mt-1 w-72 overflow-hidden rounded-lg border border-brand-border bg-brand-surface shadow-elevated">
            <ul className="max-h-80 overflow-y-auto py-1">
              {BLOCK_SPECS.map((s) => (
                <li key={s.type}>
                  <button
                    type="button"
                    onClick={() => {
                      onPick(s.type);
                      setOpen(false);
                    }}
                    className="block w-full px-3 py-2 text-left hover:bg-brand-subtle"
                  >
                    <div className="text-sm font-medium text-brand-deep">
                      {s.label}
                    </div>
                    <div className="text-xs text-brand-muted">{s.description}</div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : null}
    </div>
  );
}

// ---------- Per-block fields ----------

type Patch = Record<string, unknown>;

function BlockEditorFields({
  block,
  onChange,
}: {
  block: CmsBlock;
  onChange: (patch: Patch) => void;
}) {
  switch (block.type) {
    case "hero":
      return <HeroFields content={block.content} onChange={onChange} />;
    case "feature_grid":
      return <FeatureGridFields content={block.content} onChange={onChange} />;
    case "pricing_table":
      return <PricingTableFields content={block.content} onChange={onChange} />;
    case "testimonial_grid":
      return <TestimonialGridFields content={block.content} onChange={onChange} />;
    case "faq_accordion":
      return <FaqAccordionFields content={block.content} onChange={onChange} />;
    case "cta_section":
      return <CtaSectionFields content={block.content} onChange={onChange} />;
    case "industry_cards":
      return <IndustryCardsFields content={block.content} onChange={onChange} />;
    case "logo_cloud":
      return <LogoCloudFields content={block.content} onChange={onChange} />;
    case "update_cards":
      return <UpdateCardsFields content={block.content} onChange={onChange} />;
    case "stats":
      return <StatsFields content={block.content} onChange={onChange} />;
    case "contact_form":
      return <ContactFormFields content={block.content} onChange={onChange} />;
    case "heading":
      return <HeadingFields content={block.content} onChange={onChange} />;
    case "rich_text":
      return <RichTextFields content={block.content} onChange={onChange} />;
  }
}

// Tiny field primitives (keep separate from the global Field component so the
// editor stays compact and self-contained — these emit nothing to FormData).

function TextField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-brand-ink">{label}</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input mt-1"
      />
      {hint ? <span className="mt-0.5 block text-[11px] text-brand-muted">{hint}</span> : null}
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-brand-ink">{label}</span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        className="input mt-1"
      />
    </label>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-brand-ink">{label}</span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(Number(e.target.value))}
        className="input mt-1"
      />
    </label>
  );
}

function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-brand-ink">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="input mt-1"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function CheckField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-brand-ink">
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4"
      />
      {label}
    </label>
  );
}

function CommaListField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string[];
  onChange: (v: string[]) => void;
  hint?: string;
}) {
  return (
    <TextField
      label={label}
      value={value.join(", ")}
      hint={hint ?? "Comma-separated"}
      onChange={(v) =>
        onChange(
          v
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        )
      }
    />
  );
}

// ---------- Editors per block type ----------

type FieldsProps<T> = {
  content: T;
  onChange: (patch: Partial<T>) => void;
};

function HeroFields({
  content,
  onChange,
}: FieldsProps<Extract<CmsBlock, { type: "hero" }>["content"]>) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <TextField label="Eyebrow" value={content.eyebrow ?? ""} onChange={(v) => onChange({ eyebrow: v })} />
      <TextField label="Title" value={content.title} onChange={(v) => onChange({ title: v })} />
      <div className="md:col-span-2">
        <TextAreaField label="Body" value={content.body ?? ""} onChange={(v) => onChange({ body: v })} />
      </div>
      <TextField
        label="Primary CTA label"
        value={content.primary_cta?.label ?? ""}
        onChange={(v) =>
          onChange({
            primary_cta: v ? { label: v, href: content.primary_cta?.href ?? "" } : null,
          })
        }
      />
      <TextField
        label="Primary CTA href"
        value={content.primary_cta?.href ?? ""}
        onChange={(v) =>
          onChange({
            primary_cta: v ? { label: content.primary_cta?.label ?? "", href: v } : null,
          })
        }
      />
      <TextField
        label="Secondary CTA label"
        value={content.secondary_cta?.label ?? ""}
        onChange={(v) =>
          onChange({
            secondary_cta: v ? { label: v, href: content.secondary_cta?.href ?? "" } : null,
          })
        }
      />
      <TextField
        label="Secondary CTA href"
        value={content.secondary_cta?.href ?? ""}
        onChange={(v) =>
          onChange({
            secondary_cta: v ? { label: content.secondary_cta?.label ?? "", href: v } : null,
          })
        }
      />
      <div className="md:col-span-2 space-y-2">
        <TextField
          label="Media URL"
          hint="Paste a URL, or upload below. PNG/WebP preferred; SVG allowed if it follows the Phase 2 SVG policy. Never AI-generated vendor logos."
          value={content.media?.url ?? ""}
          onChange={(v) =>
            onChange({ media: v ? { url: v, alt: content.media?.alt ?? "" } : null })
          }
        />
        <CmsMediaPicker
          altText={content.media?.alt ?? content.title}
          label={`hero — ${content.title}`}
          onUploaded={(url) =>
            onChange({ media: { url, alt: content.media?.alt ?? "" } })
          }
        />
      </div>
      <TextField
        label="Media alt text"
        value={content.media?.alt ?? ""}
        onChange={(v) =>
          onChange({ media: content.media?.url ? { url: content.media.url, alt: v } : content.media ?? null })
        }
      />
    </div>
  );
}

function FeatureGridFields({
  content,
  onChange,
}: FieldsProps<Extract<CmsBlock, { type: "feature_grid" }>["content"]>) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <TextField label="Title" value={content.title ?? ""} onChange={(v) => onChange({ title: v })} />
        <SelectField<string>
          label="Columns"
          value={String(content.columns)}
          options={[
            { value: "2", label: "2 columns" },
            { value: "3", label: "3 columns" },
            { value: "4", label: "4 columns" },
          ]}
          onChange={(v) => onChange({ columns: Number(v) as 2 | 3 | 4 })}
        />
        <div className="md:col-span-2">
          <TextAreaField label="Subtitle" value={content.subtitle ?? ""} onChange={(v) => onChange({ subtitle: v })} />
        </div>
      </div>
      <ItemListEditor
        label="Items"
        items={content.items}
        onChange={(items) => onChange({ items })}
        renderItem={(item, update) => (
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            <TextField label="Title" value={item.title} onChange={(v) => update({ title: v })} />
            <TextField
              label="Icon key (lucide)"
              hint="Display-only — e.g. Sparkles, Briefcase"
              value={item.icon_key ?? ""}
              onChange={(v) => update({ icon_key: v })}
            />
            <div className="md:col-span-2">
              <TextAreaField
                label="Description"
                value={item.description ?? ""}
                onChange={(v) => update({ description: v })}
              />
            </div>
            <TextField label="Link href (optional)" value={item.href ?? ""} onChange={(v) => update({ href: v || null })} />
          </div>
        )}
        empty={{ icon_key: "Sparkles", title: "New feature", description: "", href: null }}
      />
    </div>
  );
}

function PricingTableFields({
  content,
  onChange,
}: FieldsProps<Extract<CmsBlock, { type: "pricing_table" }>["content"]>) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <TextField label="Title" value={content.title ?? ""} onChange={(v) => onChange({ title: v })} />
      <CheckField
        label="Show annual / monthly toggle"
        value={content.show_annual_toggle}
        onChange={(v) => onChange({ show_annual_toggle: v })}
      />
      <div className="md:col-span-2">
        <TextAreaField label="Subtitle" value={content.subtitle ?? ""} onChange={(v) => onChange({ subtitle: v })} />
      </div>
      <div className="md:col-span-2">
        <CommaListField
          label="Plan slugs (empty = all published plans)"
          hint="e.g. starter, professional, business, scale"
          value={content.plan_slugs}
          onChange={(v) => onChange({ plan_slugs: v })}
        />
      </div>
    </div>
  );
}

function TestimonialGridFields({
  content,
  onChange,
}: FieldsProps<Extract<CmsBlock, { type: "testimonial_grid" }>["content"]>) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <TextField label="Title" value={content.title ?? ""} onChange={(v) => onChange({ title: v })} />
      <SelectField<"grid" | "carousel">
        label="Layout"
        value={content.layout}
        options={[
          { value: "grid", label: "Grid" },
          { value: "carousel", label: "Carousel (Phase 4)" },
        ]}
        onChange={(v) => onChange({ layout: v })}
      />
      <TextField
        label="Industry filter (key)"
        value={content.industry_filter ?? ""}
        onChange={(v) => onChange({ industry_filter: v })}
      />
      <div className="md:col-span-2">
        <CommaListField
          label="Testimonial IDs (empty = all published)"
          value={content.testimonial_ids}
          onChange={(v) => onChange({ testimonial_ids: v })}
        />
      </div>
    </div>
  );
}

function FaqAccordionFields({
  content,
  onChange,
}: FieldsProps<Extract<CmsBlock, { type: "faq_accordion" }>["content"]>) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <TextField label="Title" value={content.title ?? ""} onChange={(v) => onChange({ title: v })} />
      <TextField
        label="Category filter"
        hint="e.g. general, billing, security, integrations, ai"
        value={content.category ?? ""}
        onChange={(v) => onChange({ category: v })}
      />
      <div className="md:col-span-2">
        <CommaListField
          label="FAQ IDs (empty = filter by category instead)"
          value={content.faq_ids}
          onChange={(v) => onChange({ faq_ids: v })}
        />
      </div>
    </div>
  );
}

function CtaSectionFields({
  content,
  onChange,
}: FieldsProps<Extract<CmsBlock, { type: "cta_section" }>["content"]>) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <TextField label="Title" value={content.title} onChange={(v) => onChange({ title: v })} />
      <SelectField<"brand" | "neutral" | "dark">
        label="Tone"
        value={content.tone}
        options={[
          { value: "brand", label: "Brand gradient" },
          { value: "neutral", label: "Neutral / white" },
          { value: "dark", label: "Dark navy" },
        ]}
        onChange={(v) => onChange({ tone: v })}
      />
      <div className="md:col-span-2">
        <TextAreaField label="Body" value={content.body ?? ""} onChange={(v) => onChange({ body: v })} />
      </div>
      <TextField
        label="Primary CTA label"
        value={content.primary_cta.label}
        onChange={(v) => onChange({ primary_cta: { label: v, href: content.primary_cta.href } })}
      />
      <TextField
        label="Primary CTA href"
        value={content.primary_cta.href}
        onChange={(v) => onChange({ primary_cta: { label: content.primary_cta.label, href: v } })}
      />
      <TextField
        label="Secondary CTA label"
        value={content.secondary_cta?.label ?? ""}
        onChange={(v) =>
          onChange({ secondary_cta: v ? { label: v, href: content.secondary_cta?.href ?? "" } : null })
        }
      />
      <TextField
        label="Secondary CTA href"
        value={content.secondary_cta?.href ?? ""}
        onChange={(v) =>
          onChange({ secondary_cta: v ? { label: content.secondary_cta?.label ?? "", href: v } : null })
        }
      />
    </div>
  );
}

function IndustryCardsFields({
  content,
  onChange,
}: FieldsProps<Extract<CmsBlock, { type: "industry_cards" }>["content"]>) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <TextField label="Title" value={content.title ?? ""} onChange={(v) => onChange({ title: v })} />
      <div className="md:col-span-2">
        <TextAreaField label="Subtitle" value={content.subtitle ?? ""} onChange={(v) => onChange({ subtitle: v })} />
      </div>
      <div className="md:col-span-2">
        <CommaListField
          label="Industry keys (empty = all)"
          hint="e.g. real_estate, contractor, healthcare, home_care, local_business, other"
          value={content.industry_keys}
          onChange={(v) => onChange({ industry_keys: v })}
        />
      </div>
    </div>
  );
}

function LogoCloudFields({
  content,
  onChange,
}: FieldsProps<Extract<CmsBlock, { type: "logo_cloud" }>["content"]>) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <TextField label="Title" value={content.title ?? ""} onChange={(v) => onChange({ title: v })} />
        <TextField label="Subtitle" value={content.subtitle ?? ""} onChange={(v) => onChange({ subtitle: v })} />
      </div>
      <ItemListEditor
        label="Logos (PNG/WebP preferred; SVG only if in integrations/logos/svg-approved/. No AI-generated vendor logos.)"
        items={content.logos}
        onChange={(logos) => onChange({ logos })}
        renderItem={(item, update) => (
          <div className="space-y-2">
            <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
              <TextField label="Label" value={item.label} onChange={(v) => update({ label: v })} />
              <TextField label="Image URL" value={item.image_url} onChange={(v) => update({ image_url: v })} />
              <TextField label="Href (optional)" value={item.href ?? ""} onChange={(v) => update({ href: v || null })} />
            </div>
            <CmsMediaPicker
              altText={item.label}
              label={`logo — ${item.label}`}
              onUploaded={(url) => update({ image_url: url })}
            />
          </div>
        )}
        empty={{ label: "Customer", image_url: "", href: null }}
      />
    </div>
  );
}

function UpdateCardsFields({
  content,
  onChange,
}: FieldsProps<Extract<CmsBlock, { type: "update_cards" }>["content"]>) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      <TextField label="Title" value={content.title ?? ""} onChange={(v) => onChange({ title: v })} />
      <NumberField label="Limit" value={content.limit} min={1} max={12} onChange={(v) => onChange({ limit: v })} />
      <TextField
        label="Category (optional)"
        value={content.category ?? ""}
        onChange={(v) => onChange({ category: v })}
      />
    </div>
  );
}

function StatsFields({
  content,
  onChange,
}: FieldsProps<Extract<CmsBlock, { type: "stats" }>["content"]>) {
  return (
    <div className="space-y-3">
      <TextField label="Title" value={content.title ?? ""} onChange={(v) => onChange({ title: v })} />
      <ItemListEditor
        label="Items"
        items={content.items}
        onChange={(items) => onChange({ items })}
        renderItem={(item, update) => (
          <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
            <TextField label="Value" value={item.value} onChange={(v) => update({ value: v })} />
            <TextField label="Suffix" value={item.suffix ?? ""} onChange={(v) => update({ suffix: v })} />
            <TextField label="Label" value={item.label} onChange={(v) => update({ label: v })} />
          </div>
        )}
        empty={{ value: "0", suffix: "", label: "Stat" }}
      />
    </div>
  );
}

function ContactFormFields({
  content,
  onChange,
}: FieldsProps<Extract<CmsBlock, { type: "contact_form" }>["content"]>) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <TextField label="Title" value={content.title ?? ""} onChange={(v) => onChange({ title: v })} />
      <TextField
        label="Form slug"
        hint="Slug of a row in the `forms` table (Phase 4)"
        value={content.form_slug}
        onChange={(v) => onChange({ form_slug: v })}
      />
      <div className="md:col-span-2">
        <TextAreaField label="Body" value={content.body ?? ""} onChange={(v) => onChange({ body: v })} />
      </div>
      <div className="md:col-span-2">
        <TextField
          label="Success message"
          value={content.success_message ?? ""}
          onChange={(v) => onChange({ success_message: v })}
        />
      </div>
    </div>
  );
}

function HeadingFields({
  content,
  onChange,
}: FieldsProps<Extract<CmsBlock, { type: "heading" }>["content"]>) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <TextField label="Title" value={content.title} onChange={(v) => onChange({ title: v })} />
      <SelectField<string>
        label="Level"
        value={String(content.level)}
        options={[
          { value: "2", label: "H2" },
          { value: "3", label: "H3" },
          { value: "4", label: "H4" },
        ]}
        onChange={(v) => onChange({ level: Number(v) as 2 | 3 | 4 })}
      />
    </div>
  );
}

function RichTextFields({
  content,
  onChange,
}: FieldsProps<Extract<CmsBlock, { type: "rich_text" }>["content"]>) {
  return <TextAreaField label="Body" value={content.body} rows={8} onChange={(v) => onChange({ body: v })} />;
}

// ---------- Generic list editor ----------

function ItemListEditor<T>({
  label,
  items,
  onChange,
  renderItem,
  empty,
}: {
  label: string;
  items: T[];
  onChange: (next: T[]) => void;
  renderItem: (item: T, update: (patch: Partial<T>) => void) => React.ReactNode;
  empty: T;
}) {
  return (
    <div className="space-y-2 rounded-xl border border-brand-border bg-brand-subtle p-3">
      <div className="flex items-center justify-between">
        <div className="text-xs font-medium text-brand-ink">{label}</div>
        <button
          type="button"
          onClick={() => onChange([...items, structuredClone(empty)])}
          className="inline-flex h-7 items-center gap-1 rounded-md bg-brand-violet px-2 text-xs font-medium text-white hover:opacity-95"
        >
          <Plus className="h-3 w-3" /> Add item
        </button>
      </div>
      {items.length === 0 ? (
        <div className="rounded-md border border-dashed border-brand-border bg-brand-surface p-3 text-center text-xs text-brand-muted">
          No items yet.
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((item, idx) => (
            <li
              key={idx}
              className="space-y-2 rounded-lg border border-brand-border bg-brand-surface p-3"
            >
              {renderItem(item, (patch) => {
                const next = [...items];
                next[idx] = { ...item, ...patch } as T;
                onChange(next);
              })}
              <div className="flex items-center justify-end gap-1">
                <IconBtn
                  onClick={() => {
                    if (idx === 0) return;
                    const next = [...items];
                    const [moved] = next.splice(idx, 1);
                    next.splice(idx - 1, 0, moved);
                    onChange(next);
                  }}
                  label="Move up"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                </IconBtn>
                <IconBtn
                  onClick={() => {
                    if (idx === items.length - 1) return;
                    const next = [...items];
                    const [moved] = next.splice(idx, 1);
                    next.splice(idx + 1, 0, moved);
                    onChange(next);
                  }}
                  label="Move down"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </IconBtn>
                <IconBtn
                  onClick={() => onChange(items.filter((_, i) => i !== idx))}
                  label="Remove"
                  destructive
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </IconBtn>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
