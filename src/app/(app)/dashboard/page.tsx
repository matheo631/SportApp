import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/history/StatusBadge";
import { buildTimeline, totalPlannedSeconds } from "@/lib/timer/buildTimeline";
import { formatDurationLong } from "@/lib/utils/formatTime";
import type {
  WorkoutSession,
  WorkoutTemplateWithBlocks,
} from "@/lib/types/domain";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const templatesQuery = supabase
    .from("workout_templates")
    .select("*, template_blocks(*)")
    .order("created_at", { ascending: false })
    .limit(5);
  const sessionsQuery = supabase
    .from("workout_sessions")
    .select("*")
    .order("started_at", { ascending: false })
    .limit(3);

  const [templatesResult, sessionsResult] = await Promise.all([
    templatesQuery,
    sessionsQuery,
  ]);
  const templates = templatesResult.data as WorkoutTemplateWithBlocks[] | null;
  const recentSessions = sessionsResult.data as WorkoutSession[] | null;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-xl font-bold tracking-tight">
          Salut{user?.email ? `, ${user.email.split("@")[0]}` : ""}
        </h1>
        <p className="mt-1 text-sm text-muted">Prêt pour une séance ?</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/templates/new">
          <Button>+ Nouvelle séance</Button>
        </Link>
        <Link href="/templates">
          <Button variant="secondary">Voir mes séances</Button>
        </Link>
        <Link href="/stats">
          <Button variant="secondary">Statistiques</Button>
        </Link>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Tes séances
        </h2>
        {(!templates || templates.length === 0) && (
          <Card>
            <p className="text-sm text-muted">
              Aucune séance configurée. Crée-en une pour commencer.
            </p>
          </Card>
        )}
        <div className="flex flex-col gap-3">
          {(templates ?? []).map((template) => {
            const duration = totalPlannedSeconds(
              buildTimeline(template.template_blocks),
            );
            return (
              <Card key={template.id}>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{template.name}</h3>
                    <p className="mt-1 text-xs text-muted">
                      {template.template_blocks.length} bloc
                      {template.template_blocks.length > 1 ? "s" : ""} ·{" "}
                      {formatDurationLong(duration)}
                    </p>
                  </div>
                  <Link href={`/run/${template.id}`}>
                    <Button>Lancer</Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Historique récent
          </h2>
          <Link href="/history" className="text-xs font-medium text-accent-green">
            Tout voir
          </Link>
        </div>
        {(!recentSessions || recentSessions.length === 0) && (
          <Card>
            <p className="text-sm text-muted">Pas encore de séance effectuée.</p>
          </Card>
        )}
        <div className="flex flex-col gap-3">
          {(recentSessions ?? []).map((session) => (
            <Link key={session.id} href={`/history/${session.id}`}>
              <Card className="transition-colors hover:bg-surface-hover">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">
                      {session.template_name_snapshot}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {new Date(session.started_at).toLocaleDateString(
                        "fr-FR",
                        { day: "2-digit", month: "short" },
                      )}
                    </p>
                  </div>
                  <StatusBadge status={session.status} />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
