export type PhaseType =
  | "prepare"
  | "work"
  | "rest_between_rounds"
  | "rest_after_block";

export interface Phase {
  type: PhaseType;
  blockIndex: number;
  exerciseName: string;
  round: number;
  totalRounds: number;
  durationSec: number;
  /** "reps" phases never auto-advance — see TimerEngine.tick(). Only "work" phases can be "reps". */
  mode?: "duration" | "reps";
  reps?: number;
}

export type EngineStatus =
  | "idle"
  | "running"
  | "paused"
  | "completed"
  | "abandoned";

export type CueType =
  | "work_starts"
  | "rest_starts"
  | "work_ends_warning"
  | "rest_ends_warning";

export interface EngineSnapshot {
  status: EngineStatus;
  timeline: Phase[];
  currentPhaseIndex: number;
  currentPhase: Phase | null;
  remainingMs: number;
  elapsedInPhaseMs: number;
  totalElapsedMs: number;
  totalPlannedMs: number;
}
