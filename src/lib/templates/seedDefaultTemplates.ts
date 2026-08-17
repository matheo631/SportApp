import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_TEMPLATES } from "./defaultTemplates";

/**
 * Inserts the starter templates (see defaultTemplates.ts) for a user who has
 * none yet. Guarded by an insert into `user_onboarding` (primary key on
 * user_id) so that concurrent calls — e.g. two dashboard requests racing
 * right after signup — only ever seed once instead of duplicating.
 */
export async function seedDefaultTemplates(
  supabase: SupabaseClient,
  userId: string,
): Promise<void> {
  const { error: lockError } = await supabase
    .from("user_onboarding")
    .insert({ user_id: userId });
  if (lockError) return;

  const { data: sports } = await supabase.from("sports").select("id, name");
  const sportIdByName = new Map<string, string>(
    (sports ?? []).map((s: { id: string; name: string }) => [s.name, s.id]),
  );

  for (const template of DEFAULT_TEMPLATES) {
    const { data: inserted, error: insertError } = await supabase
      .from("workout_templates")
      .insert({
        user_id: userId,
        name: template.name,
        description: template.description,
        sport_id: sportIdByName.get(template.sportName) ?? null,
      })
      .select("id")
      .single();

    if (insertError || !inserted) continue;

    await supabase.from("template_blocks").insert(
      template.blocks.map((block, index) => ({
        template_id: inserted.id,
        position: index,
        exercise_name: block.exercise_name,
        exercise_slug: block.exercise_slug,
        rounds: block.rounds,
        work_mode: block.work_mode,
        work_seconds: block.work_seconds,
        work_reps: block.work_reps,
        rest_between_rounds_seconds: block.rest_between_rounds_seconds,
        rest_after_block_seconds: block.rest_after_block_seconds,
      })),
    );
  }
}
