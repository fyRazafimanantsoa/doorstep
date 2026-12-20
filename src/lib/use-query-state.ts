"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

// Keep page state in the URL, so filters and open panels survive a refresh
// and can be shared as a link.
export function useQueryParams() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const update = useCallback(
    (changes: Record<string, string | null>, options?: { push?: boolean }) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value === null || value === "") params.delete(key);
        else params.set(key, value);
      }
      const query = params.toString();
      const url = query ? `${pathname}?${query}` : pathname;
      if (options?.push) {
        router.push(url, { scroll: false });
      } else {
        router.replace(url, { scroll: false });
      }
    },
    [pathname, router, searchParams],
  );

  return { searchParams, update };
}

export function useQueryState(key: string, fallback = "") {
  const { searchParams, update } = useQueryParams();
  const value = searchParams.get(key) ?? fallback;
  const setValue = useCallback(
    (next: string | null, options?: { push?: boolean }) =>
      update({ [key]: next === fallback ? null : next }, options),
    [fallback, key, update],
  );
  return [value, setValue] as const;
}
