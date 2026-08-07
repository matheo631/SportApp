import type { CueType } from "@/lib/timer/types";
import { vibrationPreference } from "@/lib/preferences";

// Not supported on iOS Safari (Apple has never implemented the Vibration
// API, even in standalone/PWA mode) — this silently no-ops there.
const PATTERNS: Record<CueType, number | number[]> = {
  work_starts: 200,
  rest_starts: 100,
  work_ends_warning: [80, 60, 80],
  rest_ends_warning: [80, 60, 80],
};

export function vibrateIfEnabled(cue: CueType) {
  if (!vibrationPreference.get()) return;
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) return;
  navigator.vibrate(PATTERNS[cue]);
}
