"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface DrawerProps {
  /** Truthy value of `?create=<value>` opens the drawer. */
  paramName?: string;
  match: string | string[];
  title: string;
  description?: string;
  children: ReactNode;
  width?: "sm" | "md" | "lg";
}

const widths = {
  sm: "max-w-md",
  md: "max-w-xl",
  lg: "max-w-3xl",
};

/**
 * URL-driven drawer. Open by linking with `?create=<value>` (or whichever
 * `paramName`). Close updates the URL so the browser back-button works.
 */
export function Drawer({
  paramName = "create",
  match,
  title,
  description,
  children,
  width = "md",
}: DrawerProps) {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const current = params.get(paramName);
  const matches = Array.isArray(match) ? match : [match];
  const open = current !== null && matches.includes(current);

  const [mounted, setMounted] = useState(false);
  const closeBtn = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (open) {
      setMounted(true);
      closeBtn.current?.focus();
      const original = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = original;
      };
    }
    const t = setTimeout(() => setMounted(false), 200);
    return () => clearTimeout(t);
  }, [open]);

  if (!mounted && !open) return null;

  function close() {
    const sp = new URLSearchParams(params.toString());
    sp.delete(paramName);
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={cn(
        "fixed inset-0 z-50 transition-opacity",
        open ? "opacity-100" : "pointer-events-none opacity-0"
      )}
    >
      <button
        type="button"
        aria-label="Close drawer"
        onClick={close}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
      />
      <div
        className={cn(
          "absolute right-0 top-0 flex h-full w-full flex-col bg-brand-surface shadow-2xl transition-transform duration-200 ease-out",
          widths[width],
          open ? "translate-x-0" : "translate-x-full"
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-brand-border px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-brand-deep">{title}</h2>
            {description ? (
              <p className="text-sm text-brand-muted">{description}</p>
            ) : null}
          </div>
          <button
            ref={closeBtn}
            type="button"
            onClick={close}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-brand-border text-brand-muted hover:bg-brand-subtle"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
