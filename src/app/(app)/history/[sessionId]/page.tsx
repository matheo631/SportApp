import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/history/StatusBadge";
import { formatDurationLong } from "@/lib/utils/formatTime";
import type { WorkoutSessionWithBlocks } from "@/lib/types/domain";

export default async function SessionDetailPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const supabase = await createClient();
  const { data: session } = (await supabase
    .from("workout_sessions")
    .select("*, session_block_results(*)")
    .eq("id", sessionId)
    .single()) as { data: WorkoutSessionWithBlocks | null };

  if (!session) {
    notFound();
  }

  const blocks = [...session.session_block_results].sort(
    (a, b) => a.position - b.position,
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">
            {session.template_name_snapshot}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {new Date(session.started_at).toLocaleDateString("fr-FR", {
              day: "2-digit",
              month: "long",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>
        <StatusBadge status={session.status} />
      </div>

      <Card>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted">
              Durée réelle
            </p>
            <p className="mt-1 font-semibold">
              {session.total_duration_seconds !== null
                ? formatDurationLong(session.total_duration_seconds)
                : "—"}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted">
              Durée prévue
            </p>
            <p className="mt-1 font-semibold">
              {session.planned_duration_seconds !== null
                ? formatDurationLong(session.planned_duration_seconds)
                : "—"}
            </p>
          </div>
        </div>
      </Card>

      <div className="flex flex-col gap-3">
        {blocks.map((block, index) => (
          <Card key={block.id}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-accent-orange">
                Bloc {index + 1}
              </span>
              <span
                className={
                  block.completed
                    ? "text-xs font-medium text-accent-green"
                    : "text-xs font-medium text-muted"
                }
              >
                {block.rounds_completed}/{block.rounds_planned} rounds
              </span>
            </div>
            <p className="mt-2 text-sm font-medium">{block.exercise_name}</p>
            <p className="mt-1 text-xs text-muted">
              {block.work_mode === "reps"
                ? `${block.work_reps} répétitions`
                : `${block.work_seconds}s travail`}{" "}
              / {block.rest_between_rounds_seconds}s repos
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
