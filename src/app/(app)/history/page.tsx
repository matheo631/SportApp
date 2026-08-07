import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/history/StatusBadge";
import { formatDurationLong } from "@/lib/utils/formatTime";
import type { WorkoutSession } from "@/lib/types/domain";

export default async function HistoryPage() {
  const supabase = await createClient();
  const { data: sessions } = (await supabase
    .from("workout_sessions")
    .select("*")
    .order("started_at", { ascending: false })
    .limit(50)) as { data: WorkoutSession[] | null };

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
          <Link key={session.id} href={`/history/${session.id}`}>
            <Card className="transition-colors hover:bg-surface-hover">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">
                    {session.template_name_snapshot}
                  </h2>
                  <p className="mt-1 text-xs text-muted">
                    {new Date(session.started_at).toLocaleDateString("fr-FR", {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {session.total_duration_seconds !== null &&
                      ` · ${formatDurationLong(session.total_duration_seconds)}`}
                  </p>
                </div>
                <StatusBadge status={session.status} />
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
