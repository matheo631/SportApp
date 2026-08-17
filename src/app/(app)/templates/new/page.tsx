import { createClient } from "@/lib/supabase/server";
import { TemplateForm } from "@/components/templates/TemplateForm";
import { getOwnedEquipment } from "@/lib/exercises/getOwnedEquipment";
import type { Sport } from "@/lib/types/domain";

export default async function NewTemplatePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const sportsQuery = supabase.from("sports").select("*").order("name");
  const [sportsResult, ownedEquipment] = await Promise.all([
    sportsQuery,
    user ? getOwnedEquipment(supabase, user.id) : Promise.resolve([]),
  ]);
  const sports = sportsResult.data as Sport[] | null;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-bold tracking-tight">Nouvelle séance</h1>
      <TemplateForm sports={sports ?? []} ownedEquipment={ownedEquipment} />
    </div>
  );
}
