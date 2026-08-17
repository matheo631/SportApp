import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DeleteTemplateButton } from "@/components/templates/DeleteTemplateButton";
import { ProgressionSuggestion } from "@/components/templates/ProgressionSuggestion";
import { buildTimeline, totalPlannedSeconds } from "@/lib/timer/buildTimeline";
import { formatDurationLong } from "@/lib/utils/formatTime";
import type { WorkoutTemplateWithBlocks } from "@/lib/types/domain";

export default async function TemplateDetailPage({
  params,
}: {
  params: Promise<{ templateId: string }>;
}) {
  const { templateId } = await params;
  const supabase = await createClient();

  const templateQuery = supabase
    .from("workout_templates")
    .select("*, template_blocks(*)")
    .eq("id", templateId)
    .single();
  const completedSessionQuery = supabase
    .from("workout_sessions")
    .select("id")
    .eq("template_id", templateId)
    .eq("status", "completed")
    .limit(1);

  const [templateResult, completedSessionResult] = await Promise.all([
    templateQuery,
    completedSessionQuery,
  ]);
  const template = templateResult.data as WorkoutTemplateWithBlocks | null;
  const hasCompletedSession = (completedSessionResult.data?.length ?? 0) > 0;

  if (!template) {
    notFound();
  }

  const blocks = [...template.template_blocks].sort(
    (a, b) => a.position - b.position,
  );
  const duration = totalPlannedSeconds(buildTimeline(blocks));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">{template.name}</h1>
        {template.description && (
          <p className="mt-1 text-sm text-muted">{template.description}</p>
        )}
        <p className="mt-1 text-xs text-muted">
          {blocks.length} bloc{blocks.length > 1 ? "s" : ""} · durée estimée{" "}
          {formatDurationLong(duration)}
        </p>
      </div>

      {hasCompletedSession && <ProgressionSuggestion blocks={blocks} />}

      <div className="flex flex-col gap-3">
        {blocks.map((block, index) => (
          <Card key={block.id}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-accent-orange">
                Bloc {index + 1}
              </span>
              <span className="text-sm font-medium">{block.exercise_name}</span>
            </div>
            <p className="mt-2 text-sm text-muted">
              {block.rounds} rounds ·{" "}
              {block.work_mode === "reps"
                ? `${block.work_reps} répétitions`
                : `${block.work_seconds}s travail`}{" "}
              / {block.rest_between_rounds_seconds}s repos
              {block.rest_after_block_seconds > 0 &&
                ` · ${block.rest_after_block_seconds}s de repos après le bloc`}
            </p>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Link href={`/run/${template.id}`}>
          <Button size="lg">Lancer la séance</Button>
        </Link>
        <Link href={`/templates/${template.id}/edit`}>
          <Button variant="secondary">Modifier</Button>
        </Link>
        <DeleteTemplateButton templateId={template.id} />
      </div>
    </div>
  );
}
