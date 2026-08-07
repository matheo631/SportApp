import type { TemplateBlock } from "@/lib/types/domain";
import type { Phase } from "./types";

interface BuildTimelineOptions {
  /** Countdown before the first "work" phase, to give time to get in position. */
  prepareSeconds?: number;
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
        durationSec: block.work_seconds,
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
