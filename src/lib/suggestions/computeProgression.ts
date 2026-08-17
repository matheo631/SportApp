import type { TemplateBlock, WorkMode } from "@/lib/types/domain";

export interface ProgressedBlock {
  id: string;
  exercise_name: string;
  work_mode: WorkMode;
  previousValue: number;
  newValue: number;
}

/**
 * Bumps each block's workload by `percent`, rounded to the nearest unit.
 * Duration-mode blocks increase work_seconds; reps-mode blocks increase
 * work_reps instead. The +1 floor guarantees a visible change even on small
 * values where rounding alone would give back the same value.
 */
export function computeProgression(
  blocks: TemplateBlock[],
  percent: number,
): ProgressedBlock[] {
  return blocks.map((block) => {
    const previousValue =
      block.work_mode === "reps" ? (block.work_reps ?? 0) : block.work_seconds;
    return {
      id: block.id,
      exercise_name: block.exercise_name,
      work_mode: block.work_mode,
      previousValue,
      newValue: Math.max(
        previousValue + 1,
        Math.round(previousValue * (1 + percent / 100)),
      ),
    };
  });
}
