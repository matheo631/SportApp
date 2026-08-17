import type { SupabaseClient } from "@supabase/supabase-js";
import type { Equipment } from "./exerciseLibrary";

export async function getOwnedEquipment(
  supabase: SupabaseClient,
  userId: string,
): Promise<Equipment[]> {
  const { data } = await supabase
    .from("user_equipment_settings")
    .select("owned_equipment")
    .eq("user_id", userId)
    .maybeSingle();
  return (data?.owned_equipment as Equipment[] | undefined) ?? [];
}
