import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/Card";
import { AddSportForm } from "@/components/sports/AddSportForm";
import type { Sport } from "@/lib/types/domain";

export default async function SportsPage() {
  const supabase = await createClient();
  const { data: sports } = await supabase
    .from("sports")
    .select("*")
    .order("name") as { data: Sport[] | null };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Sports</h1>
        <p className="mt-1 text-sm text-muted">
          Choisis parmi les activités proposées ou ajoute les tiennes.
        </p>
      </div>

      <Card>
        <AddSportForm />
      </Card>

      <ul className="flex flex-col gap-2">
        {(sports ?? []).map((sport) => (
          <li
            key={sport.id}
            className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3"
          >
            <span className="text-sm font-medium">{sport.name}</span>
            {sport.user_id === null && (
              <span className="text-xs uppercase tracking-wide text-muted">
                Standard
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
