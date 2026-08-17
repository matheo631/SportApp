import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/history/StatusBadge";
import { formatDistance, formatDurationLong, formatPace } from "@/lib/utils/formatTime";
import type { RunSession } from "@/lib/types/domain";

export function RunFeedCard({ run }: { run: RunSession }) {
  const avgPaceSecondsPerKm =
    run.distance_meters > 0
      ? Math.round((run.duration_seconds / run.distance_meters) * 1000)
      : null;

  return (
    <Link href={`/run-gps/${run.id}`}>
      <Card className="transition-colors hover:bg-surface-hover">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Course à pied</p>
            <p className="mt-1 text-xs text-muted">
              {new Date(run.started_at).toLocaleDateString("fr-FR", {
                day: "2-digit",
                month: "short",
              })}
            </p>
          </div>
          <StatusBadge status={run.status} />
        </div>
        <p className="mt-2 text-xs text-muted">
          {formatDistance(run.distance_meters)} ·{" "}
          {formatDurationLong(run.duration_seconds)} ·{" "}
          {formatPace(avgPaceSecondsPerKm)}
        </p>
      </Card>
    </Link>
  );
}
