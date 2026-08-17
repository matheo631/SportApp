import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/history/StatusBadge";
import { formatDurationLong } from "@/lib/utils/formatTime";
import type { SessionStatus } from "@/lib/types/domain";

export interface SessionFeedItem {
  id: string;
  template_name_snapshot: string;
  started_at: string;
  status: SessionStatus;
  total_duration_seconds: number | null;
  sportName: string | null;
  roundsCompleted: number;
  roundsPlanned: number;
}

export interface RawSessionRow {
  id: string;
  template_name_snapshot: string;
  started_at: string;
  status: SessionStatus;
  total_duration_seconds: number | null;
  sports: { name: string } | { name: string }[] | null;
  session_block_results: { rounds_completed: number; rounds_planned: number }[];
}

/** Normalizes a nested Supabase select (`sports(name), session_block_results(...)`) into a SessionFeedItem. */
export function toSessionFeedItem(row: RawSessionRow): SessionFeedItem {
  const sport = Array.isArray(row.sports) ? row.sports[0] : row.sports;
  return {
    id: row.id,
    template_name_snapshot: row.template_name_snapshot,
    started_at: row.started_at,
    status: row.status,
    total_duration_seconds: row.total_duration_seconds,
    sportName: sport?.name ?? null,
    roundsCompleted: row.session_block_results.reduce((sum, b) => sum + b.rounds_completed, 0),
    roundsPlanned: row.session_block_results.reduce((sum, b) => sum + b.rounds_planned, 0),
  };
}

export function SessionFeedCard({ session }: { session: SessionFeedItem }) {
  return (
    <Link href={`/history/${session.id}`}>
      <Card className="transition-colors hover:bg-surface-hover">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">{session.template_name_snapshot}</p>
            <p className="mt-1 text-xs text-muted">
              {new Date(session.started_at).toLocaleDateString("fr-FR", {
                day: "2-digit",
                month: "short",
              })}
              {session.sportName && ` · ${session.sportName}`}
            </p>
          </div>
          <StatusBadge status={session.status} />
        </div>
        <p className="mt-2 text-xs text-muted">
          {session.total_duration_seconds !== null
            ? formatDurationLong(session.total_duration_seconds)
            : "—"}
          {session.roundsPlanned > 0 &&
            ` · ${session.roundsCompleted}/${session.roundsPlanned} rounds`}
        </p>
      </Card>
    </Link>
  );
}
