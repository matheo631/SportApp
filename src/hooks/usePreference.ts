"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { BooleanPreference } from "@/lib/preferences/booleanPreference";

/**
 * Generic reader/toggle for a BooleanPreference via useSyncExternalStore —
 * avoids the hydration mismatch (and the setState-in-effect lint error) that
 * a plain useState+useEffect read of localStorage would cause.
 */
export function usePreference(pref: BooleanPreference) {
  const enabled = useSyncExternalStore(
    pref.subscribe,
    pref.get,
    () => pref.defaultValue,
  );

  const toggle = useCallback(() => {
    pref.set(!pref.get());
  }, [pref]);

  return { enabled, toggle };
}
