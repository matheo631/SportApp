import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/Card";
import { WeekBarChart } from "@/components/stats/WeekBarChart";
import { computeStats } from "@/lib/stats/computeStats";
import { formatDurationLong } from "@/lib/utils/formatTime";
import type { WorkoutSession } from "@/lib/types/domain";

export default async function StatsPage() {
  const supabase = await createClient();

  const sixtyDaysAgo = new Date();
  sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

  const { data: sessions } = (await supabase
    .from("workout_sessions")
    .select("*")
    .gte("started_at", sixtyDaysAgo.toISOString())
    .order("started_at", { ascending: false })) as {
    data: WorkoutSession[] | null;
  };

  const stats = computeStats(sessions ?? []);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Statistiques</h1>
        <p className="mt-1 text-sm text-muted">
          Ton activité sur les 60 derniers jours.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card>
          <p className="text-xs uppercase tracking-wide text-muted">
            Cette semaine
          </p>
          <p className="mt-1 text-2xl font-bold text-accent-green">
            {stats.weekSessions}
          </p>
          <p className="text-xs text-muted">
            séance{stats.weekSessions > 1 ? "s" : ""} ·{" "}
            {formatDurationLong(stats.weekMinutes * 60)}
          </p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wide text-muted">
            Ce mois-ci
          </p>
          <p className="mt-1 text-2xl font-bold text-accent-green">
            {stats.monthSessions}
          </p>
          <p className="text-xs text-muted">
            séance{stats.monthSessions > 1 ? "s" : ""} ·{" "}
            {formatDurationLong(stats.monthMinutes * 60)}
          </p>
        </Card>
      </div>

      <Card>
        <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted">
          Minutes d&apos;entraînement — 7 derniers jours
        </p>
        <WeekBarChart days={stats.last7Days} />
      </Card>
    </div>
  );
}
