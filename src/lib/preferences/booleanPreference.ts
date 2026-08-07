/**
 * A boolean user preference persisted to localStorage with pub-sub, so it can
 * be read via React's useSyncExternalStore without hydration mismatches.
 * Shared by the audio/vibration/voice toggles on the run screen.
 */
export interface BooleanPreference {
  key: string;
  defaultValue: boolean;
  get: () => boolean;
  set: (value: boolean) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createBooleanPreference(
  key: string,
  defaultValue: boolean,
): BooleanPreference {
  const listeners = new Set<() => void>();

  function get(): boolean {
    if (typeof window === "undefined") return defaultValue;
    const stored = window.localStorage.getItem(key);
    if (stored === null) return defaultValue;
    return stored === "true";
  }

  function set(value: boolean) {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(key, String(value));
    listeners.forEach((listener) => listener());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  return { key, defaultValue, get, set, subscribe };
}
