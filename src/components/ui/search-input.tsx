"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchInputProps {
  /** Search-param name to write to (defaults to "q"). */
  paramName?: string;
  placeholder?: string;
  /** Debounce in ms (defaults to 300). */
  debounceMs?: number;
  className?: string;
}

export function SearchInput({
  paramName = "q",
  placeholder = "Search…",
  debounceMs = 300,
  className,
}: SearchInputProps) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const initial = params.get(paramName) ?? "";
  const [value, setValue] = useState(initial);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep input in sync when URL changes externally (e.g. back button).
  useEffect(() => {
    setValue(params.get(paramName) ?? "");
  }, [params, paramName]);

  const commit = useCallback(
    (next: string) => {
      const sp = new URLSearchParams(params.toString());
      const trimmed = next.trim();
      if (trimmed) sp.set(paramName, trimmed);
      else sp.delete(paramName);
      // Reset pagination when the query changes.
      sp.delete("page");
      const qs = sp.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, paramName, pathname, router]
  );

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value;
    setValue(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => commit(v), debounceMs);
  }

  function onClear() {
    if (timer.current) clearTimeout(timer.current);
    setValue("");
    commit("");
  }

  return (
    <div className={cn("relative w-full max-w-sm", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
      <input
        className="input h-9 pl-9 pr-9"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        aria-label={placeholder}
      />
      {value ? (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-brand-muted hover:bg-slate-100 hover:text-brand-ink"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}
