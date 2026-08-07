import { createClient } from "@/lib/supabase/server";
import { TemplateForm } from "@/components/templates/TemplateForm";
import type { Sport } from "@/lib/types/domain";

export default async function NewTemplatePage() {
  const supabase = await createClient();
  const { data: sports } = (await supabase
    .from("sports")
    .select("*")
    .order("name")) as { data: Sport[] | null };

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-bold tracking-tight">Nouvelle séance</h1>
      <TemplateForm sports={sports ?? []} />
    </div>
  );
}
