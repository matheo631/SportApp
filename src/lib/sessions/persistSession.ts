import type { SupabaseClient } from "@supabase/supabase-js";
import type { EngineSnapshot, Phase } from "@/lib/timer/types";
import type { TemplateBlock } from "@/lib/types/domain";
import { totalPlannedSeconds } from "@/lib/timer/buildTimeline";

interface PersistSessionParams {
  supabase: SupabaseClient;
  userId: string;
  templateId: string | null;
  templateName: string;
  sportId: string | null;
  blocks: TemplateBlock[];
  timeline: Phase[];
  snapshot: EngineSnapshot;
  startedAt: Date;
  status: "completed" | "abandoned";
}

/**
 * Writes a workout_sessions row plus one session_block_results row per
 * block, deriving rounds_completed from how far the timeline got. Returns
 * the new session id, or null on failure.
 */
export async function persistSession({
  supabase,
  userId,
  templateId,
  templateName,
  sportId,
  blocks,
  timeline,
  snapshot,
  startedAt,
  status,
}: PersistSessionParams): Promise<string | null> {
  const { data: session, error } = await supabase
    .from("workout_sessions")
    .insert({
      user_id: userId,
      template_id: templateId,
      template_name_snapshot: templateName,
      sport_id: sportId,
      started_at: startedAt.toISOString(),
      ended_at: new Date().toISOString(),
      status,
      planned_duration_seconds: totalPlannedSeconds(timeline),
      total_duration_seconds: Math.round(snapshot.totalElapsedMs / 1000),
    })
    .select("id")
    .single();

  if (error || !session) return null;

  const completedUpToIndex =
    status === "completed" ? timeline.length : snapshot.currentPhaseIndex;

  const results = blocks.map((block, blockIndex) => {
    const roundsCompleted = timeline.filter(
      (phase, i) =>
        phase.type === "work" &&
        phase.blockIndex === blockIndex &&
        i < completedUpToIndex,
    ).length;

    return {
      session_id: session.id,
      position: block.position,
      exercise_name: block.exercise_name,
      rounds_planned: block.rounds,
      rounds_completed: roundsCompleted,
      work_mode: block.work_mode,
      work_seconds: block.work_seconds,
      work_reps: block.work_reps,
      rest_between_rounds_seconds: block.rest_between_rounds_seconds,
      rest_after_block_seconds: block.rest_after_block_seconds,
      completed: roundsCompleted >= block.rounds,
    };
  });

  await supabase.from("session_block_results").insert(results);

  return session.id as string;
}
