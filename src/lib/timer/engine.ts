import type { CueType, EngineSnapshot, EngineStatus, Phase } from "./types";

const WARNING_MS = 5000;

/**
 * Timestamp-based interval timer state machine (idle → running → paused →
 * completed/abandoned). No React, no timers of its own — a caller drives it
 * by calling `tick(Date.now())` on every animation frame / interval and
 * reads `getSnapshot()` to render. Because remaining time is always derived
 * from wall-clock timestamps (never decremented tick by tick), the engine
 * stays correct even if ticks are delayed or throttled (e.g. backgrounded
 * tab) — see AGENTS.md / README for why this matters.
 */
export class TimerEngine {
  readonly timeline: Phase[];
  readonly totalPlannedMs: number;

  private status: EngineStatus = "idle";
  private currentPhaseIndex = 0;
  private phaseStartedAtMs = 0;
  private pauseStartedAtMs: number | null = null;
  private pausedAccumulatedMsInPhase = 0;
  private cuesFiredForPhase = new Set<CueType>();

  constructor(timeline: Phase[]) {
    this.timeline = timeline;
    this.totalPlannedMs = timeline.reduce(
      (sum, phase) => sum + phase.durationSec * 1000,
      0,
    );
  }

  start(now: number = Date.now()): CueType[] {
    if (this.status !== "idle" || this.timeline.length === 0) return [];
    this.currentPhaseIndex = 0;
    this.phaseStartedAtMs = now;
    this.pausedAccumulatedMsInPhase = 0;
    this.pauseStartedAtMs = null;
    this.cuesFiredForPhase = new Set();
    this.status = "running";

    const cue = this.entryCueFor(this.timeline[0]);
    if (cue) {
      this.cuesFiredForPhase.add(cue);
      return [cue];
    }
    return [];
  }

  pause(now: number = Date.now()) {
    if (this.status !== "running") return;
    this.status = "paused";
    this.pauseStartedAtMs = now;
  }

  resume(now: number = Date.now()) {
    if (this.status !== "paused" || this.pauseStartedAtMs === null) return;
    this.pausedAccumulatedMsInPhase += now - this.pauseStartedAtMs;
    this.pauseStartedAtMs = null;
    this.status = "running";
  }

  /** Manually jump to the next phase (only while actively running). */
  skip(now: number = Date.now()): CueType[] {
    if (this.status !== "running") return [];
    this.currentPhaseIndex += 1;
    this.pausedAccumulatedMsInPhase = 0;
    this.cuesFiredForPhase = new Set();

    if (this.currentPhaseIndex >= this.timeline.length) {
      this.status = "completed";
      return [];
    }

    this.phaseStartedAtMs = now;
    const cue = this.entryCueFor(this.timeline[this.currentPhaseIndex]);
    if (cue) {
      this.cuesFiredForPhase.add(cue);
      return [cue];
    }
    return [];
  }

  abandon() {
    if (this.status === "completed" || this.status === "abandoned") return;
    this.status = "abandoned";
  }

  /**
   * Recomputes state against `now`. Returns cues that should be played as a
   * result of this tick. If more than one phase is crossed in a single call
   * (e.g. the tab was backgrounded for minutes), intermediate cues/warnings
   * are suppressed — only the cue for the phase we actually land on fires,
   * so the user doesn't get a burst of stale beeps on refocus.
   */
  tick(now: number = Date.now()): CueType[] {
    if (this.status !== "running") return [];

    let phaseAdvances = 0;
    let landingCue: CueType | null = null;
    let safety = 0;

    while (this.status === "running" && safety <= this.timeline.length) {
      safety++;
      const phase = this.timeline[this.currentPhaseIndex];
      if (!phase) {
        this.status = "completed";
        break;
      }

      // Reps-based work phases have no real deadline (pace depends on the
      // user) — they only ever advance via skip(), never by elapsing.
      if (phase.mode === "reps") {
        break;
      }

      const durationMs = phase.durationSec * 1000;
      const elapsed = now - this.phaseStartedAtMs - this.pausedAccumulatedMsInPhase;
      const remaining = durationMs - elapsed;

      if (remaining > 0) {
        if (
          phaseAdvances === 0 &&
          remaining <= WARNING_MS &&
          durationMs > WARNING_MS
        ) {
          const warningCue = this.warningCueFor(phase);
          if (!this.cuesFiredForPhase.has(warningCue)) {
            this.cuesFiredForPhase.add(warningCue);
            return [warningCue];
          }
        }
        break;
      }

      // Phase elapsed — advance, carrying the overshoot into the next phase
      // so cumulative drift doesn't build up across many short rounds.
      const overshootMs = -remaining;
      this.currentPhaseIndex += 1;
      this.pausedAccumulatedMsInPhase = 0;
      this.cuesFiredForPhase = new Set();
      phaseAdvances++;

      if (this.currentPhaseIndex >= this.timeline.length) {
        this.status = "completed";
        landingCue = null;
        break;
      }

      this.phaseStartedAtMs = now - overshootMs;
      const nextPhase = this.timeline[this.currentPhaseIndex];
      landingCue = this.entryCueFor(nextPhase);
      if (landingCue) {
        this.cuesFiredForPhase.add(landingCue);
      }
    }

    return landingCue ? [landingCue] : [];
  }

  getSnapshot(now: number = Date.now()): EngineSnapshot {
    const phase = this.timeline[this.currentPhaseIndex] ?? null;
    let remainingMs = 0;
    let elapsedInPhaseMs = 0;

    if (phase) {
      const durationMs = phase.durationSec * 1000;
      const activePauseMs =
        this.status === "paused" && this.pauseStartedAtMs !== null
          ? now - this.pauseStartedAtMs
          : 0;
      const pausedMs = this.pausedAccumulatedMsInPhase + activePauseMs;
      elapsedInPhaseMs = Math.min(
        durationMs,
        Math.max(0, now - this.phaseStartedAtMs - pausedMs),
      );
      remainingMs = Math.max(0, durationMs - elapsedInPhaseMs);
    }

    const completedPhasesMs = this.timeline
      .slice(0, this.currentPhaseIndex)
      .reduce((sum, p) => sum + p.durationSec * 1000, 0);

    return {
      status: this.status,
      timeline: this.timeline,
      currentPhaseIndex: this.currentPhaseIndex,
      currentPhase: phase,
      remainingMs,
      elapsedInPhaseMs,
      totalElapsedMs: completedPhasesMs + elapsedInPhaseMs,
      totalPlannedMs: this.totalPlannedMs,
    };
  }

  private entryCueFor(phase: Phase): CueType | null {
    if (phase.type === "prepare") return null;
    return phase.type === "work" ? "work_starts" : "rest_starts";
  }

  private warningCueFor(phase: Phase): CueType {
    return phase.type === "work" ? "work_ends_warning" : "rest_ends_warning";
  }
}
