import type { TemplateBlock } from "@/lib/types/domain";

export interface ProgressedBlock {
  id: string;
  exercise_name: string;
  work_seconds: number;
  newWorkSeconds: number;
}

/**
 * Bumps each block's work_seconds by `percent`, rounded to the nearest
 * second. The +1 floor guarantees a visible change even on short work
 * intervals where rounding alone would give back the same value
 * (e.g. 10s * 1.05 rounds to 10s without it).
 */
export function computeProgression(
  blocks: TemplateBlock[],
  percent: number,
): ProgressedBlock[] {
  return blocks.map((block) => ({
    id: block.id,
    exercise_name: block.exercise_name,
    work_seconds: block.work_seconds,
    newWorkSeconds: Math.max(
      block.work_seconds + 1,
      Math.round(block.work_seconds * (1 + percent / 100)),
    ),
  }));
}
