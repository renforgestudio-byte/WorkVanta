"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";

const DropdownContext = createContext<{
  open: boolean;
  setOpen: (v: boolean) => void;
  triggerRef: React.MutableRefObject<HTMLButtonElement | null> | null;
  contentRef: React.MutableRefObject<HTMLDivElement | null> | null;
} | null>(null);

export function DropdownMenu({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!open) return;
      const content = contentRef.current;
      const trigger = triggerRef.current;
      if (content && !content.contains(e.target as Node) && trigger && !trigger.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <DropdownContext.Provider value={{ open, setOpen, triggerRef, contentRef }}>
      <div className="relative inline-block">{children}</div>
    </DropdownContext.Provider>
  );
}

export function DropdownTrigger({ children }: { children: React.ReactNode }) {
  const ctx = useContext(DropdownContext);
  if (!ctx) throw new Error("DropdownTrigger must be used inside DropdownMenu");
  return (
    <button
      type="button"
      ref={ctx.triggerRef}
      aria-expanded={ctx.open}
      aria-haspopup="menu"
      onClick={() => ctx.setOpen(!ctx.open)}
      className="focus:outline-none"
    >
      {children}
    </button>
  );
}

export function DropdownContent({ children, className }: { children: React.ReactNode; className?: string }) {
  const ctx = useContext(DropdownContext);
  if (!ctx) throw new Error("DropdownContent must be used inside DropdownMenu");
  const contentRef = ctx.contentRef;

  useEffect(() => {
    if (!ctx.open) return;
    const el = contentRef!.current;
    if (el) {
      const first = el.querySelector<HTMLElement>("button, [role='menuitem'], input");
      first?.focus();
    }
  }, [ctx.open, contentRef]);
  if (!ctx.open) return null;
  return (
    <div
      ref={ctx.contentRef}
      role="menu"
      className={className ?? "absolute left-0 top-full z-40 mt-2 w-48 rounded border bg-brand-surface p-2 shadow-elevated"}
    >
      {children}
    </div>
  );
}

export function DropdownItem({ children, onSelect, className }: { children: React.ReactNode; onSelect?: () => void; className?: string }) {
  const ctx = useContext(DropdownContext);
  if (!ctx) throw new Error("DropdownItem must be used inside DropdownMenu");
  return (
    <button
      role="menuitem"
      tabIndex={0}
      onClick={() => {
        onSelect?.();
        ctx.setOpen(false);
      }}
      className={className ?? "w-full text-left text-sm hover:text-brand-deep"}
    >
      {children}
    </button>
  );
}

export default DropdownMenu;
