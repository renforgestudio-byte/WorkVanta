import type { ReactNode } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

/**
 * Two-mode confirm: "publish" / "unpublish". Opens via `?publish=<id>` or
 * `?unpublish=<id>`. Body should contain a form with hidden id + the matching
 * server action (publishItem / unpublishItem).
 *
 * Used by all CMS resources (pages, pricing plans, AI add-ons, updates, FAQs,
 * legal pages, industry solutions, testimonials, platform banners).
 */
export function PublishConfirmModal({
  id,
  mode,
  resourceLabel = "this item",
  children,
}: {
  id: string;
  mode: "publish" | "unpublish";
  resourceLabel?: string;
  children: ReactNode;
}) {
  const isPublish = mode === "publish";
  return (
    <ConfirmDialog
      paramName={isPublish ? "publish" : "unpublish"}
      match={id}
      title={isPublish ? "Publish this content?" : "Unpublish this content?"}
      description={
        isPublish
          ? `${resourceLabel} will become visible to the public site immediately.`
          : `${resourceLabel} will be hidden from the public site. You can republish later.`
      }
      tone={isPublish ? "warning" : "warning"}
    >
      {children}
    </ConfirmDialog>
  );
}
