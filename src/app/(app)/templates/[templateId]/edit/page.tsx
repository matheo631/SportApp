import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TemplateForm } from "@/components/templates/TemplateForm";
import { getOwnedEquipment } from "@/lib/exercises/getOwnedEquipment";
import type { Sport, WorkoutTemplateWithBlocks } from "@/lib/types/domain";

export default async function EditTemplatePage({
  params,
}: {
  params: Promise<{ templateId: string }>;
}) {
  const { templateId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const templateQuery = supabase
    .from("workout_templates")
    .select("*, template_blocks(*)")
    .eq("id", templateId)
    .single();
  const sportsQuery = supabase.from("sports").select("*").order("name");

  const [templateResult, sportsResult, ownedEquipment] = await Promise.all([
    templateQuery,
    sportsQuery,
    user ? getOwnedEquipment(supabase, user.id) : Promise.resolve([]),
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
        ownedEquipment={ownedEquipment}
        initial={{ template, blocks: template.template_blocks }}
      />
    </div>
  );
}
