"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TimerEngine } from "@/lib/timer/engine";
import type { CueType, EngineSnapshot, Phase } from "@/lib/timer/types";
import { playCueIfEnabled, unlockAudio } from "@/lib/audio/cues";
import { vibrateIfEnabled } from "@/lib/haptics";
import { speakIfEnabled } from "@/lib/voice";

const TICK_INTERVAL_MS = 250;
const COUNTDOWN_FROM_SECONDS = 3;

function announcementFor(cue: CueType, snapshot: EngineSnapshot): string | null {
  const phase = snapshot.currentPhase;
  if (!phase) return null;
  if (cue === "work_starts") return phase.exerciseName;
  if (cue === "rest_starts") return "Repos";
  return null;
}

function applyCues(cues: CueType[], snapshot: EngineSnapshot) {
  cues.forEach((cue) => {
    playCueIfEnabled(cue);
    vibrateIfEnabled(cue);
    const phrase = announcementFor(cue, snapshot);
    if (phrase) speakIfEnabled(phrase);
  });
}

export function useTimerEngine(timeline: Phase[]) {
  // Lazy useState initializer (not a ref) so the engine is created exactly
  // once without touching a ref during render.
  const [engine] = useState(() => new TimerEngine(timeline));

  const [snapshot, setSnapshot] = useState<EngineSnapshot>(() =>
    engine.getSnapshot(),
  );
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const lastPhaseIndexRef = useRef(-1);
  const lastAnnouncedSecondRef = useRef<number | null>(null);

  // Recomputes state from the engine, updates React state, and speaks a
  // "3, 2, 1" countdown as any phase nears its end (independent of the
  // engine's own cue system, which only fires once per phase entry/warning).
  const syncSnapshot = useCallback(() => {
    const snap = engine.getSnapshot();

    if (snap.currentPhaseIndex !== lastPhaseIndexRef.current) {
      lastPhaseIndexRef.current = snap.currentPhaseIndex;
      lastAnnouncedSecondRef.current = null;
    }

    if (snap.status === "running") {
      const remainingSec = Math.ceil(snap.remainingMs / 1000);
      if (
        remainingSec <= COUNTDOWN_FROM_SECONDS &&
        remainingSec >= 1 &&
        remainingSec !== lastAnnouncedSecondRef.current
      ) {
        lastAnnouncedSecondRef.current = remainingSec;
        speakIfEnabled(String(remainingSec));
      }
    }

    setSnapshot(snap);
    return snap;
  }, [engine]);

  const requestWakeLock = useCallback(async () => {
    try {
      if ("wakeLock" in navigator) {
        wakeLockRef.current = await navigator.wakeLock.request("screen");
      }
    } catch {
      // Wake lock is a nice-to-have; ignore if unsupported/denied.
    }
  }, []);

  const releaseWakeLock = useCallback(() => {
    wakeLockRef.current?.release().catch(() => {});
    wakeLockRef.current = null;
  }, []);

  useEffect(() => {
    function runTick() {
      const cues = engine.tick();
      const snap = syncSnapshot();
      applyCues(cues, snap);
    }

    const intervalId = setInterval(runTick, TICK_INTERVAL_MS);

    function handleVisibilityChange() {
      if (document.visibilityState !== "visible") return;
      runTick();
      if (engine.getSnapshot().status === "running") {
        void requestWakeLock();
      }
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [engine, requestWakeLock, syncSnapshot]);

  useEffect(() => {
    if (snapshot.status === "completed" || snapshot.status === "abandoned") {
      releaseWakeLock();
    }
  }, [snapshot.status, releaseWakeLock]);

  useEffect(() => releaseWakeLock, [releaseWakeLock]);

  const start = useCallback(() => {
    unlockAudio();
    const cues = engine.start();
    const snap = syncSnapshot();
    applyCues(cues, snap);
    void requestWakeLock();
  }, [engine, requestWakeLock, syncSnapshot]);

  const pause = useCallback(() => {
    engine.pause();
    syncSnapshot();
  }, [engine, syncSnapshot]);

  const resume = useCallback(() => {
    engine.resume();
    syncSnapshot();
  }, [engine, syncSnapshot]);

  const skip = useCallback(() => {
    const cues = engine.skip();
    const snap = syncSnapshot();
    applyCues(cues, snap);
  }, [engine, syncSnapshot]);

  const abandon = useCallback(() => {
    engine.abandon();
    syncSnapshot();
  }, [engine, syncSnapshot]);

  return { snapshot, start, pause, resume, skip, abandon };
}
