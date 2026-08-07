import type { CueType } from "@/lib/timer/types";
import { audioPreference } from "@/lib/preferences";

let audioContext: AudioContext | null = null;

/**
 * Must be called from within a user gesture handler (e.g. the "Démarrer"
 * button's onClick) to satisfy browser autoplay policies.
 */
export function unlockAudio() {
  if (typeof window === "undefined") return;
  if (!audioContext) {
    audioContext = new AudioContext();
  }
  if (audioContext.state === "suspended") {
    void audioContext.resume();
  }
}

interface Tone {
  frequency: number;
  durationMs: number;
  delayMs?: number;
}

function playTone({ frequency, durationMs, delayMs = 0 }: Tone) {
  if (!audioContext) return;
  const ctx = audioContext;
  const startAt = ctx.currentTime + delayMs / 1000;
  const durationSec = durationMs / 1000;

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;

  // Short ramps avoid audible clicks at the start/end of each beep.
  gain.gain.setValueAtTime(0, startAt);
  gain.gain.linearRampToValueAtTime(0.35, startAt + 0.015);
  gain.gain.linearRampToValueAtTime(0, startAt + durationSec);

  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + durationSec + 0.02);
}

const CUE_TONES: Record<CueType, Tone[]> = {
  // Travail qui reprend : bip aigu double, énergique.
  work_starts: [
    { frequency: 880, durationMs: 120 },
    { frequency: 1046, durationMs: 160, delayMs: 150 },
  ],
  // Repos qui commence : une tonalité grave et posée.
  rest_starts: [{ frequency: 392, durationMs: 350 }],
  // Alerte 5s avant la fin du travail (le repos approche).
  work_ends_warning: [{ frequency: 550, durationMs: 180 }],
  // Alerte 5s avant la fin du repos (le travail va reprendre).
  rest_ends_warning: [{ frequency: 660, durationMs: 180 }],
};

export function playCue(cue: CueType) {
  if (!audioContext) return;
  for (const tone of CUE_TONES[cue]) {
    playTone(tone);
  }
}

export function playCueIfEnabled(cue: CueType) {
  if (audioPreference.get()) {
    playCue(cue);
  }
}
