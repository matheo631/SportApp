import { createClient } from "@/lib/supabase/server";
import { RunTracker } from "@/components/running/RunTracker";
import type { Sport } from "@/lib/types/domain";

export default async function NewRunPage() {
  const supabase = await createClient();
  const { data: sports } = (await supabase
    .from("sports")
    .select("*")
    .eq("name", "Course à pied")) as { data: Sport[] | null };

  const sportId =
    (sports ?? []).find((s) => s.user_id !== null)?.id ??
    (sports ?? [])[0]?.id ??
    null;

  return <RunTracker sportId={sportId} />;
}
