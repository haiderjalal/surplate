"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

/**
 * Search input that waits for a pause in typing before it changes the URL.
 * One navigation per pause, not one per keystroke. Still works as a plain GET form without JavaScript.
 */
export function SearchBox({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [value, setValue] = useState(initialQuery);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function onChange(next: string) {
    setValue(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const sp = new URLSearchParams(params.toString());
      const trimmed = next.trim().slice(0, 80);
      if (trimmed) sp.set("q", trimmed);
      else sp.delete("q");
      sp.delete("page"); // a new search always starts at page 1
      startTransition(() => router.replace(`${pathname}?${sp.toString()}`, { scroll: false }));
    }, 350);
  }

  return (
    <div className="min-w-48 flex-1">
      <label htmlFor="q" className="label">Search</label>
      <input
        id="q"
        name="q"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Pizza, sushi, bread…"
        className="field"
        maxLength={80}
        autoComplete="off"
        aria-busy={pending}
      />
    </div>
  );
}
