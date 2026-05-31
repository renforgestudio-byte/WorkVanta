"use client";

import { useEffect } from "react";

/**
 * Applies the user's theme preference to the app root (`#app-root`) by
 * toggling `data-theme="dark"`. Handles "system" via matchMedia and keeps it
 * in sync when the OS theme changes. Server already sets dark for an explicit
 * "dark" pref (no flash); this keeps light/system correct.
 */
export function ThemeController({
  theme,
}: {
  theme: "light" | "dark" | "system";
}) {
  useEffect(() => {
    const root = document.getElementById("app-root");
    if (!root) return;

    const apply = () => {
      const dark =
        theme === "dark" ||
        (theme === "system" &&
          window.matchMedia("(prefers-color-scheme: dark)").matches);
      if (dark) root.dataset.theme = "dark";
      else delete root.dataset.theme;
    };

    apply();

    if (theme === "system") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      mq.addEventListener("change", apply);
      return () => mq.removeEventListener("change", apply);
    }
  }, [theme]);

  return null;
}
