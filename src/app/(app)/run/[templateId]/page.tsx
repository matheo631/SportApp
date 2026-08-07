import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { RunScreen } from "@/components/timer/RunScreen";
import { buildTimeline } from "@/lib/timer/buildTimeline";
import type { WorkoutTemplateWithBlocks } from "@/lib/types/domain";

export default async function RunPage({
  params,
}: {
  params: Promise<{ templateId: string }>;
}) {
  const { templateId } = await params;
  const supabase = await createClient();
  const { data: template } = (await supabase
    .from("workout_templates")
    .select("*, template_blocks(*)")
    .eq("id", templateId)
    .single()) as { data: WorkoutTemplateWithBlocks | null };

  if (!template) {
    notFound();
  }

  const blocks = [...template.template_blocks].sort(
    (a, b) => a.position - b.position,
  );

  if (blocks.length === 0) {
    notFound();
  }

  const timeline = buildTimeline(blocks, { prepareSeconds: 10 });

  return (
    <RunScreen
      templateId={template.id}
      templateName={template.name}
      sportId={template.sport_id}
      blocks={blocks}
      timeline={timeline}
    />
  );
}
