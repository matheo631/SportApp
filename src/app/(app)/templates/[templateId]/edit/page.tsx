import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TemplateForm } from "@/components/templates/TemplateForm";
import type { Sport, WorkoutTemplateWithBlocks } from "@/lib/types/domain";

export default async function EditTemplatePage({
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
  const sportsQuery = supabase.from("sports").select("*").order("name");

  const [templateResult, sportsResult] = await Promise.all([
    templateQuery,
    sportsQuery,
  ]);
  const template = templateResult.data as WorkoutTemplateWithBlocks | null;
  const sports = sportsResult.data as Sport[] | null;

  if (!template) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-bold tracking-tight">
        Modifier &laquo;&nbsp;{template.name}&nbsp;&raquo;
      </h1>
      <TemplateForm
        sports={sports ?? []}
        initial={{ template, blocks: template.template_blocks }}
      />
    </div>
  );
}
