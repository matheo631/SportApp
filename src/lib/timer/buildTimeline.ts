import type { TemplateBlock } from "@/lib/types/domain";
import type { Phase } from "./types";

interface BuildTimelineOptions {
  /** Countdown before the first "work" phase, to give time to get in position. */
  prepareSeconds?: number;
}

// Reps-mode blocks have no real duration (it depends on the user) — this is
// only used to keep totalPlannedSeconds/the progress bar meaningful, never
// shown as a countdown (see TimerEngine.tick()'s "reps" early-break).
const ASSUMED_SECONDS_PER_REP = 3;

function workPhaseDurationSec(block: TemplateBlock): number {
  if (block.work_mode === "reps") {
    return (block.work_reps ?? 0) * ASSUMED_SECONDS_PER_REP;
  }
  return block.work_seconds;
}

/**
 * Expands a template's blocks into a flat, ordered list of phases the timer
 * engine steps through. Zero-duration rests are dropped, and the rest after
 * the very last block is always skipped (no point resting once the workout
 * is over).
 */
export function buildTimeline(
  blocks: TemplateBlock[],
  options: BuildTimelineOptions = {},
): Phase[] {
  const sorted = [...blocks].sort((a, b) => a.position - b.position);
  const timeline: Phase[] = [];
  const prepareSeconds = options.prepareSeconds ?? 0;

  if (prepareSeconds > 0 && sorted.length > 0) {
    const first = sorted[0];
    timeline.push({
      type: "prepare",
      blockIndex: 0,
      exerciseName: first.exercise_name,
      round: 1,
      totalRounds: first.rounds,
      durationSec: prepareSeconds,
    });
  }

  sorted.forEach((block, blockIndex) => {
    for (let round = 1; round <= block.rounds; round++) {
      timeline.push({
        type: "work",
        blockIndex,
        exerciseName: block.exercise_name,
        round,
        totalRounds: block.rounds,
        durationSec: workPhaseDurationSec(block),
        mode: block.work_mode,
        reps: block.work_mode === "reps" ? (block.work_reps ?? 0) : undefined,
      });

      const isLastRoundOfBlock = round === block.rounds;
      if (!isLastRoundOfBlock && block.rest_between_rounds_seconds > 0) {
        timeline.push({
          type: "rest_between_rounds",
          blockIndex,
          exerciseName: block.exercise_name,
          round,
          totalRounds: block.rounds,
          durationSec: block.rest_between_rounds_seconds,
        });
      }
    }

    const isLastBlock = blockIndex === sorted.length - 1;
    if (!isLastBlock && block.rest_after_block_seconds > 0) {
      timeline.push({
        type: "rest_after_block",
        blockIndex,
        exerciseName: block.exercise_name,
        round: block.rounds,
        totalRounds: block.rounds,
        durationSec: block.rest_after_block_seconds,
      });
    }
  });

  return timeline;
}

export function totalPlannedSeconds(timeline: Phase[]): number {
  return timeline.reduce((sum, phase) => sum + phase.durationSec, 0);
}
