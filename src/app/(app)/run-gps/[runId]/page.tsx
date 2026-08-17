import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/history/StatusBadge";
import { RunDetailMap } from "@/components/running/RunDetailMap";
import { ElevationChart } from "@/components/running/ElevationChart";
import {
  computeElevationProfile,
  computeRunStats,
} from "@/lib/running/computeRunStats";
import {
  formatDistance,
  formatDurationLong,
  formatPace,
  formatSeconds,
} from "@/lib/utils/formatTime";
import type { RunSession } from "@/lib/types/domain";

export default async function RunDetailPage({
  params,
}: {
  params: Promise<{ runId: string }>;
}) {
  const { runId } = await params;
  const supabase = await createClient();
  const { data: run } = (await supabase
    .from("run_sessions")
    .select("*")
    .eq("id", runId)
    .single()) as { data: RunSession | null };

  if (!run) {
    notFound();
  }

  const distanceMeters = run.distance_meters;
  const stats = computeRunStats(run.route);
  const elevationProfile = computeElevationProfile(run.route);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Course à pied</h1>
          <p className="mt-1 text-sm text-muted">
            {new Date(run.started_at).toLocaleDateString("fr-FR", {
              day: "2-digit",
              month: "long",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>
        <StatusBadge status={run.status} />
      </div>

      <RunDetailMap points={run.route} />

      <Card>
        <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted">
              Distance
            </p>
            <p className="mt-1 text-lg font-bold text-accent-green">
              {formatDistance(distanceMeters)}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted">
              Durée
            </p>
            <p className="mt-1 text-lg font-bold text-accent-green">
              {formatDurationLong(run.duration_seconds)}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted">
              Allure moy.
            </p>
            <p className="mt-1 text-lg font-bold text-accent-green">
              {formatPace(stats.avgPaceSecondsPerKm)}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted">
              Dénivelé +
            </p>
            <p className="mt-1 text-lg font-bold text-accent-green">
              {run.elevation_gain_meters != null
                ? `${run.elevation_gain_meters} m`
                : "—"}
            </p>
          </div>
        </div>
      </Card>

      <Card>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">
          Profil de dénivelé
        </p>
        <ElevationChart profile={elevationProfile} />
      </Card>

      {stats.splits.length > 0 && (
        <Card>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">
            Splits par km
          </p>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-xs text-muted">
                <th className="pb-2 font-medium">Km</th>
                <th className="pb-2 font-medium">Temps</th>
                <th className="pb-2 font-medium">Allure</th>
              </tr>
            </thead>
            <tbody>
              {stats.splits.map((split) => (
                <tr key={split.km} className="border-t border-border">
                  <td className="py-1.5 font-medium">{split.km}</td>
                  <td className="py-1.5 text-muted">
                    {formatSeconds(split.durationSeconds)}
                  </td>
                  <td className="py-1.5 text-muted">
                    {formatPace(split.durationSeconds)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
