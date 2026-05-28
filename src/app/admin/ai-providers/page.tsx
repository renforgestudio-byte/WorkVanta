import Link from "next/link";
import { Sparkles, Pencil, Plus } from "lucide-react";
import { createServerClient } from "@/lib/supabase/server";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminForm } from "@/components/admin/admin-form";
import { AdminDrawer } from "@/components/admin/admin-drawer";
import { Field, Select, TextArea, Checkbox } from "@/components/ui/form-field";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  upsertProvider,
  deleteProvider,
  upsertModel,
  deleteModel,
} from "@/app/actions/admin/ai-providers";

export const metadata = { title: "AI Providers" };

interface ProviderRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  category: string;
  supports_byok: boolean;
  requires_endpoint: boolean;
  default_endpoint: string | null;
  oauth_supported: boolean;
  is_platform_default: boolean;
  status: string;
  sort_order: number;
}

interface ModelRow {
  id: string;
  provider_slug: string;
  slug: string;
  name: string;
  display_name: string | null;
  context_window: number | null;
  max_output_tokens: number | null;
  input_price_per_1m_cents: number | null;
  output_price_per_1m_cents: number | null;
  supports_vision: boolean;
  supports_tools: boolean;
  supports_streaming: boolean;
  modality: string;
  is_default: boolean;
  status: string;
}

const CATEGORIES = [
  { value: "llm", label: "LLM (chat / completion)" },
  { value: "image", label: "Image generation" },
  { value: "voice", label: "Voice / speech" },
  { value: "embedding", label: "Embeddings" },
  { value: "vision", label: "Vision" },
  { value: "multimodal", label: "Multimodal" },
];

const PROVIDER_STATUSES = [
  { value: "active", label: "Active" },
  { value: "beta", label: "Beta" },
  { value: "disabled", label: "Disabled" },
];

const MODEL_STATUSES = [
  { value: "active", label: "Active" },
  { value: "beta", label: "Beta" },
  { value: "deprecated", label: "Deprecated" },
  { value: "disabled", label: "Disabled" },
];

const MODALITIES = [
  { value: "text", label: "Text" },
  { value: "image", label: "Image" },
  { value: "voice", label: "Voice" },
  { value: "embedding", label: "Embedding" },
  { value: "multimodal", label: "Multimodal" },
];

export default async function AiProvidersAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; new?: string; new_model?: string; edit_model?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createServerClient();
  const [{ data: providers }, { data: models }] = await Promise.all([
    supabase
      .from("ai_provider_catalog")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase
      .from("ai_model_catalog")
      .select("*")
      .order("provider_slug", { ascending: true })
      .order("slug", { ascending: true }),
  ]);

  const providerRows = (providers ?? []) as ProviderRow[];
  const modelRows = (models ?? []) as ModelRow[];
  const editingProvider = sp.edit
    ? providerRows.find((p) => p.id === sp.edit) ?? null
    : null;
  const editingModel = sp.edit_model
    ? modelRows.find((m) => m.id === sp.edit_model) ?? null
    : null;

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="AI Providers"
        description="Catalog of AI providers and models that workspaces can choose from. Workspace API keys are encrypted; only metadata lives here."
        actions={
          <>
            <Link
              href="?new_model=1"
              className="btn-secondary h-9 px-3 text-sm"
              replace
              scroll={false}
            >
              <Plus className="h-3.5 w-3.5" />
              New model
            </Link>
            <Link
              href="?new=1"
              className="btn-primary h-9 px-3 text-sm"
              replace
              scroll={false}
            >
              <Plus className="h-3.5 w-3.5" />
              New provider
            </Link>
          </>
        }
      />

      {/* Providers ----------------------------------------------------- */}
      <section className="card overflow-hidden">
        <div className="border-b border-brand-border px-5 py-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand-violet" />
            <h2 className="text-sm font-semibold text-brand-deep">Providers</h2>
          </div>
        </div>
        {providerRows.length === 0 ? (
          <div className="p-8 text-center text-sm text-brand-muted">
            No providers yet. Add one to make it available to workspaces.
          </div>
        ) : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-brand-muted">
              <tr>
                <th className="px-4 py-2 text-left">Provider</th>
                <th className="px-4 py-2 text-left">Category</th>
                <th className="px-4 py-2 text-left">BYOK</th>
                <th className="px-4 py-2 text-left">Status</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {providerRows.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-brand-ink">{p.name}</div>
                    <div className="text-xs text-brand-muted">
                      <code>{p.slug}</code>
                      {p.is_platform_default ? (
                        <Badge tone="violet" className="ml-2">
                          Platform default
                        </Badge>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-brand-ink">{p.category}</td>
                  <td className="px-4 py-2.5">
                    {p.supports_byok ? (
                      <Badge tone="green">BYOK</Badge>
                    ) : (
                      <Badge tone="slate">Platform only</Badge>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge
                      tone={
                        p.status === "active"
                          ? "green"
                          : p.status === "beta"
                            ? "amber"
                            : "slate"
                      }
                    >
                      {p.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Link
                      href={`?edit=${p.id}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-brand-blue hover:underline"
                      replace
                      scroll={false}
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </Link>
                    <Link
                      href={`?confirm=delete_provider_${p.id}`}
                      className="ml-3 inline-flex text-xs font-medium text-red-700 hover:underline"
                      replace
                      scroll={false}
                    >
                      Delete
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Models -------------------------------------------------------- */}
      <section className="card overflow-hidden">
        <div className="border-b border-brand-border px-5 py-3">
          <h2 className="text-sm font-semibold text-brand-deep">Models</h2>
          <p className="text-xs text-brand-muted">
            Per-provider model catalog. Workspaces pick a model per AI feature.
          </p>
        </div>
        {modelRows.length === 0 ? (
          <div className="p-8 text-center text-sm text-brand-muted">
            No models yet.
          </div>
        ) : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-brand-muted">
              <tr>
                <th className="px-4 py-2 text-left">Model</th>
                <th className="px-4 py-2 text-left">Provider</th>
                <th className="px-4 py-2 text-left">Modality</th>
                <th className="px-4 py-2 text-left">Capabilities</th>
                <th className="px-4 py-2 text-left">Status</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {modelRows.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-brand-ink">
                      {m.display_name ?? m.name}
                    </div>
                    <div className="text-xs text-brand-muted">
                      <code>{m.slug}</code>
                      {m.is_default ? (
                        <Badge tone="violet" className="ml-2">
                          Provider default
                        </Badge>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-brand-ink">{m.provider_slug}</td>
                  <td className="px-4 py-2.5 text-brand-ink">{m.modality}</td>
                  <td className="px-4 py-2.5 text-xs">
                    {m.supports_vision ? <Badge tone="blue">Vision</Badge> : null}{" "}
                    {m.supports_tools ? <Badge tone="cyan">Tools</Badge> : null}{" "}
                    {m.supports_streaming ? (
                      <Badge tone="slate">Streaming</Badge>
                    ) : null}
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge
                      tone={
                        m.status === "active"
                          ? "green"
                          : m.status === "beta"
                            ? "amber"
                            : m.status === "deprecated"
                              ? "amber"
                              : "slate"
                      }
                    >
                      {m.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Link
                      href={`?edit_model=${m.id}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-brand-blue hover:underline"
                      replace
                      scroll={false}
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </Link>
                    <Link
                      href={`?confirm=delete_model_${m.id}`}
                      className="ml-3 inline-flex text-xs font-medium text-red-700 hover:underline"
                      replace
                      scroll={false}
                    >
                      Delete
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* ----- Provider create / edit drawer ----- */}
      <AdminDrawer match={["1", ...(editingProvider ? [editingProvider.id] : [])]} title={editingProvider ? "Edit provider" : "New provider"} description="Providers are shown in workspace AI settings.">
        <AdminForm
          action={async (fd) => {
            "use server";
            await upsertProvider(fd);
          }}
          submitLabel={editingProvider ? "Save provider" : "Create provider"}
        >
          {editingProvider ? (
            <input type="hidden" name="id" value={editingProvider.id} />
          ) : null}
          <Field
            name="slug"
            label="Slug"
            required
            defaultValue={editingProvider?.slug ?? ""}
            hint="Lowercase + underscores. e.g. anthropic, openai, google_gemini"
          />
          <Field
            name="name"
            label="Display name"
            required
            defaultValue={editingProvider?.name ?? ""}
          />
          <Select
            name="category"
            label="Category"
            options={CATEGORIES}
            defaultValue={editingProvider?.category ?? "llm"}
          />
          <TextArea
            name="description"
            label="Description"
            defaultValue={editingProvider?.description ?? ""}
          />
          <Field
            name="default_endpoint"
            label="Default endpoint (optional)"
            type="url"
            defaultValue={editingProvider?.default_endpoint ?? ""}
            hint="For self-hosted / OpenAI-compatible providers."
          />
          <Field
            name="sort_order"
            label="Sort order"
            type="number"
            defaultValue={String(editingProvider?.sort_order ?? 0)}
          />
          <Select
            name="status"
            label="Status"
            options={PROVIDER_STATUSES}
            defaultValue={editingProvider?.status ?? "active"}
          />
          <Checkbox
            name="supports_byok"
            label="Supports workspace BYOK (API key per workspace)"
            defaultChecked={editingProvider?.supports_byok ?? true}
          />
          <Checkbox
            name="requires_endpoint"
            label="Requires a custom endpoint URL"
            defaultChecked={editingProvider?.requires_endpoint ?? false}
          />
          <Checkbox
            name="oauth_supported"
            label="Supports OAuth (instead of API key)"
            defaultChecked={editingProvider?.oauth_supported ?? false}
          />
          <Checkbox
            name="is_platform_default"
            label="Is the platform default provider"
            defaultChecked={editingProvider?.is_platform_default ?? false}
          />
        </AdminForm>
      </AdminDrawer>

      {/* ----- Model create / edit drawer ----- */}
      <AdminDrawer
        paramName="new_model"
        match="1"
        title="New model"
        description="Per-provider model that workspaces can select for AI features."
      >
        <ModelForm providers={providerRows} />
      </AdminDrawer>
      <AdminDrawer
        paramName="edit_model"
        match={editingModel ? editingModel.id : "__none__"}
        title="Edit model"
      >
        {editingModel ? (
          <ModelForm providers={providerRows} model={editingModel} />
        ) : null}
      </AdminDrawer>

      {/* ----- Delete confirms (URL-driven) ----- */}
      {providerRows.map((p) => (
        <ConfirmDialog
          key={`del-prov-${p.id}`}
          match={`delete_provider_${p.id}`}
          title={`Delete provider "${p.name}"?`}
          description="Deletes the provider and (cascade) every model that referenced it. Workspace settings rows that referenced this provider will be left orphaned."
        >
          <form
            action={async (fd) => {
              "use server";
              await deleteProvider(fd);
            }}
            className="flex justify-end gap-2"
          >
            <input type="hidden" name="id" value={p.id} />
            <Link
              href="?"
              replace
              scroll={false}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-brand-border px-4 text-sm font-medium text-brand-ink hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700"
            >
              Delete
            </button>
          </form>
        </ConfirmDialog>
      ))}
      {modelRows.map((m) => (
        <ConfirmDialog
          key={`del-model-${m.id}`}
          match={`delete_model_${m.id}`}
          title={`Delete model "${m.display_name ?? m.name}"?`}
          description="Workspaces using this model will fall back to the provider default."
        >
          <form
            action={async (fd) => {
              "use server";
              await deleteModel(fd);
            }}
            className="flex justify-end gap-2"
          >
            <input type="hidden" name="id" value={m.id} />
            <Link
              href="?"
              replace
              scroll={false}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-brand-border px-4 text-sm font-medium text-brand-ink hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700"
            >
              Delete
            </button>
          </form>
        </ConfirmDialog>
      ))}
    </div>
  );
}

function ModelForm({
  providers,
  model,
}: {
  providers: ProviderRow[];
  model?: ModelRow;
}) {
  const providerOptions = providers
    .filter((p) => p.status !== "disabled")
    .map((p) => ({ value: p.slug, label: `${p.name} (${p.slug})` }));
  return (
    <AdminForm
      action={async (fd) => {
        "use server";
        await upsertModel(fd);
      }}
      submitLabel={model ? "Save model" : "Create model"}
    >
      {model ? <input type="hidden" name="id" value={model.id} /> : null}
      <Select
        name="provider_slug"
        label="Provider"
        options={providerOptions}
        defaultValue={model?.provider_slug ?? providerOptions[0]?.value ?? ""}
      />
      <Field name="slug" label="Slug" required defaultValue={model?.slug ?? ""} />
      <Field name="name" label="Name" required defaultValue={model?.name ?? ""} />
      <Field
        name="display_name"
        label="Display name (optional)"
        defaultValue={model?.display_name ?? ""}
      />
      <Select
        name="modality"
        label="Modality"
        options={MODALITIES}
        defaultValue={model?.modality ?? "text"}
      />
      <Field
        name="context_window"
        label="Context window (tokens)"
        type="number"
        defaultValue={model?.context_window ? String(model.context_window) : ""}
      />
      <Field
        name="max_output_tokens"
        label="Max output tokens"
        type="number"
        defaultValue={
          model?.max_output_tokens ? String(model.max_output_tokens) : ""
        }
      />
      <Field
        name="input_price_per_1m_cents"
        label="Input price (cents per 1M tokens)"
        type="number"
        defaultValue={
          model?.input_price_per_1m_cents
            ? String(model.input_price_per_1m_cents)
            : ""
        }
      />
      <Field
        name="output_price_per_1m_cents"
        label="Output price (cents per 1M tokens)"
        type="number"
        defaultValue={
          model?.output_price_per_1m_cents
            ? String(model.output_price_per_1m_cents)
            : ""
        }
      />
      <Select
        name="status"
        label="Status"
        options={MODEL_STATUSES}
        defaultValue={model?.status ?? "active"}
      />
      <Checkbox
        name="is_default"
        label="Is the default model for this provider"
        defaultChecked={model?.is_default ?? false}
      />
      <Checkbox
        name="supports_vision"
        label="Supports vision input"
        defaultChecked={model?.supports_vision ?? false}
      />
      <Checkbox
        name="supports_tools"
        label="Supports tool / function calling"
        defaultChecked={model?.supports_tools ?? false}
      />
      <Checkbox
        name="supports_streaming"
        label="Supports streaming responses"
        defaultChecked={model?.supports_streaming ?? true}
      />
    </AdminForm>
  );
}
