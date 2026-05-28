import type { ReactNode } from "react";
import { Drawer } from "@/components/ui/drawer";

interface AdminDrawerProps {
  /** Search-param values that open this drawer. Defaults to `["new"]`. */
  match?: string | string[];
  paramName?: string;
  title: string;
  description?: string;
  children: ReactNode;
  width?: "sm" | "md" | "lg";
}

/**
 * Thin wrapper around the project's URL-driven Drawer, with admin defaults.
 * Open via `?new=1` for create or `?edit=<id>` for edit. Pages render two
 * drawers (one matching "new", one matching the row ids) when both modes are
 * needed.
 */
export function AdminDrawer({
  match = "1",
  paramName = "new",
  title,
  description,
  children,
  width = "md",
}: AdminDrawerProps) {
  return (
    <Drawer
      paramName={paramName}
      match={match}
      title={title}
      description={description}
      width={width}
    >
      {children}
    </Drawer>
  );
}
