import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/Card";
import { WeekBarChart } from "@/components/stats/WeekBarChart";
import { SportLineChart } from "@/components/stats/SportLineChart";
import { ActivityGrid } from "@/components/stats/ActivityGrid";
import { computeStats } from "@/lib/stats/computeStats";
import { assignSportColors, computeSportSeries } from "@/lib/stats/computeSportSeries";
import { computeActivityGrid } from "@/lib/stats/computeActivityGrid";
import { computeAllTimeStats, type AllTimeStatsSession } from "@/lib/stats/computeAllTimeStats";
import { formatDurationLong } from "@/lib/utils/formatTime";
import type { Sport, WorkoutSession } from "@/lib/types/domain";

const RANGE_PRESETS = [7, 30, 90];
const ACTIVITY_GRID_WEEKS = 12;
const ALL_TIME_DAYS_BACK = 1095; // ~3 years — bounds the query, effectively "all" for a personal app

export default async function StatsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const { range: rangeParam } = await searchParams;
  const range = RANGE_PRESETS.includes(Number(rangeParam))
    ? Number(rangeParam)
    : 7;

  const supabase = await createClient();

  const daysBack = Math.max(60, range, ACTIVITY_GRID_WEEKS * 7);
  const windowStart = new Date();
  windowStart.setDate(windowStart.getDate() - daysBack);

  const allTimeStart = new Date();
  allTimeStart.setDate(allTimeStart.getDate() - ALL_TIME_DAYS_BACK);

  const sessionsQuery = supabase
    .from("workout_sessions")
    .select("*")
    .gte("started_at", windowStart.toISOString())
    .order("started_at", { ascending: false });
  const sportsQuery = supabase.from("sports").select("*");
  const allTimeSessionsQuery = supabase
    .from("workout_sessions")
    .select("template_name_snapshot, sport_id, started_at, status, total_duration_seconds, session_block_results(rounds_completed)")
    .gte("started_at", allTimeStart.toISOString());

  const [sessionsResult, sportsResult, allTimeResult] = await Promise.all([
    sessionsQuery,
    sportsQuery,
    allTimeSessionsQuery,
  ]);
  const sessions = sessionsResult.data as WorkoutSession[] | null;
  const sports = sportsResult.data as Sport[] | null;
  const allTimeSessions = allTimeResult.data as AllTimeStatsSession[] | null;

  const stats = computeStats(sessions ?? []);
  const sportColors = assignSportColors(sports ?? []);
  const sportSeries = computeSportSeries(sessions ?? [], sportColors, range);
  const activityGrid = computeActivityGrid(sessions ?? [], ACTIVITY_GRID_WEEKS);
  const sportNamesById = new Map((sports ?? []).map((s) => [s.id, s.name]));
  const allTime = computeAllTimeStats(allTimeSessions ?? [], sportNamesById);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Statistiques</h1>
        <p className="mt-1 text-sm text-muted">
          Ton activité sur les 60 derniers jours.
        </p>
      </div>

      <Card className="overflow-x-auto">
        <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted">
          Grille d&apos;activité — {ACTIVITY_GRID_WEEKS} dernières semaines
        </p>
        <ActivityGrid weeks={activityGrid} />
      </Card>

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
          Mes statistiques
        </p>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted">Total séances</p>
            <p className="mt-1 text-2xl font-bold text-accent-green">
              {allTime.totalSessions}
            </p>
            <p className="text-xs text-muted">
              {formatDurationLong(allTime.totalMinutes * 60)} au total
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted">Moyenne / semaine</p>
            <p className="mt-1 text-2xl font-bold text-accent-green">
              {allTime.avgSessionsPerWeek}
            </p>
            <p className="text-xs text-muted">
              séance{allTime.avgSessionsPerWeek > 1 ? "s" : ""} ·{" "}
              {formatDurationLong(allTime.avgMinutesPerWeek * 60)}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted">Série actuelle</p>
            <p className="mt-1 text-2xl font-bold text-accent-orange">
              {allTime.currentStreakDays}
            </p>
            <p className="text-xs text-muted">
              jour{allTime.currentStreakDays > 1 ? "s" : ""} d&apos;affilée · record{" "}
              {allTime.bestStreakDays}j
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted">Sport favori</p>
            <p className="mt-1 truncate text-lg font-bold text-foreground">
              {allTime.topSport?.name ?? "—"}
            </p>
            <p className="text-xs text-muted">
              {allTime.topSport
                ? `${allTime.topSport.sessions} séance${allTime.topSport.sessions > 1 ? "s" : ""}`
                : "Aucune séance"}
            </p>
          </div>
        </div>

        {(allTime.longestSession || allTime.mostRoundsSession) && (
          <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4 text-sm">
            {allTime.longestSession && (
              <p className="text-muted">
                🏆 Séance la plus longue :{" "}
                <span className="text-foreground">{allTime.longestSession.templateName}</span> ·{" "}
                {formatDurationLong(allTime.longestSession.value * 60)}
              </p>
            )}
            {allTime.mostRoundsSession && (
              <p className="text-muted">
                🔥 Le plus de rounds :{" "}
                <span className="text-foreground">{allTime.mostRoundsSession.templateName}</span> ·{" "}
                {allTime.mostRoundsSession.value} rounds
              </p>
            )}
          </div>
        )}
      </Card>

      <Card>
        <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted">
          Minutes d&apos;entraînement — 7 derniers jours
        </p>
        <WeekBarChart days={stats.last7Days} />
      </Card>

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Minutes par sport
          </p>
          <div className="flex overflow-hidden rounded-md border border-border text-xs">
            {RANGE_PRESETS.map((preset) => (
              <Link
                key={preset}
                href={`/stats?range=${preset}`}
                className={`px-2.5 py-1 font-medium ${
                  range === preset
                    ? "bg-accent-green text-[#04140a]"
                    : "text-muted"
                }`}
              >
                {preset}j
              </Link>
            ))}
          </div>
        </div>
        <SportLineChart days={sportSeries.days} series={sportSeries.series} />
      </Card>
    </div>
  );
}
