import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  SessionFeedCard,
  toSessionFeedItem,
  type RawSessionRow,
} from "@/components/history/SessionFeedCard";
import { buildTimeline, totalPlannedSeconds } from "@/lib/timer/buildTimeline";
import { formatDurationLong } from "@/lib/utils/formatTime";
import { seedDefaultTemplates } from "@/lib/templates/seedDefaultTemplates";
import type { WorkoutTemplateWithBlocks } from "@/lib/types/domain";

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
    .select("*, sports(name), session_block_results(rounds_completed, rounds_planned)")
    .order("started_at", { ascending: false })
    .limit(3);

  const [templatesResult, sessionsResult] = await Promise.all([
    templatesQuery,
    sessionsQuery,
  ]);
  let templates = templatesResult.data as WorkoutTemplateWithBlocks[] | null;
  const recentSessions = sessionsResult.data as RawSessionRow[] | null;

  // Un compte tout neuf n'a aucune séance : on lui donne des exemples prêts à
  // lancer plutôt qu'un écran vide au tout premier chargement.
  if (user && (!templates || templates.length === 0)) {
    await seedDefaultTemplates(supabase, user.id);
    const reseeded = await supabase
      .from("workout_templates")
      .select("*, template_blocks(*)")
      .order("created_at", { ascending: false })
      .limit(5);
    templates = reseeded.data as WorkoutTemplateWithBlocks[] | null;
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">
            Salut{user?.email ? `, ${user.email.split("@")[0]}` : ""}
          </h1>
          <p className="mt-1 text-sm text-muted">Prêt pour une séance ?</p>
        </div>
        <Link href="/settings" aria-label="Paramètres">
          <Button variant="secondary" size="icon">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Button>
        </Link>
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
            <SessionFeedCard key={session.id} session={toSessionFeedItem(session)} />
          ))}
        </div>
      </section>
    </div>
  );
}
