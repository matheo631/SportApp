import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/Card";
import {
  SessionFeedCard,
  toSessionFeedItem,
  type RawSessionRow,
} from "@/components/history/SessionFeedCard";

export default async function HistoryPage() {
  const supabase = await createClient();
  const { data: sessions } = (await supabase
    .from("workout_sessions")
    .select("*, sports(name), session_block_results(rounds_completed, rounds_planned)")
    .order("started_at", { ascending: false })
    .limit(50)) as { data: RawSessionRow[] | null };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Historique</h1>
        <p className="mt-1 text-sm text-muted">Tes séances passées.</p>
      </div>

      {(!sessions || sessions.length === 0) && (
        <Card>
          <p className="text-sm text-muted">
            Aucune séance enregistrée pour l&apos;instant.
          </p>
        </Card>
      )}

      <div className="flex flex-col gap-3">
        {(sessions ?? []).map((session) => (
          <SessionFeedCard key={session.id} session={toSessionFeedItem(session)} />
        ))}
      </div>
    </div>
  );
}
