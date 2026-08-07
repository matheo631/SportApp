import { voicePreference } from "@/lib/preferences";

export function speak(text: string) {
  if (typeof window === "undefined") return;
  if (!("speechSynthesis" in window)) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "fr-FR";
  utterance.rate = 1.1;
  // Cancel anything queued so short-round timers don't pile up overlapping
  // announcements when the user skips ahead.
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

export function speakIfEnabled(text: string) {
  if (voicePreference.get()) {
    speak(text);
  }
}
