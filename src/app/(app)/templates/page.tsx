import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { buildTimeline, totalPlannedSeconds } from "@/lib/timer/buildTimeline";
import { formatDurationLong } from "@/lib/utils/formatTime";
import type { WorkoutTemplateWithBlocks } from "@/lib/types/domain";

export default async function TemplatesPage() {
  const supabase = await createClient();
  const { data: templates } = (await supabase
    .from("workout_templates")
    .select("*, template_blocks(*)")
    .order("created_at", { ascending: false })) as {
    data: WorkoutTemplateWithBlocks[] | null;
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Mes séances</h1>
          <p className="mt-1 text-sm text-muted">
            Configure une séance par intervalles et lance-la.
          </p>
        </div>
        <Link href="/templates/new">
          <Button>+ Nouvelle</Button>
        </Link>
      </div>

      {(!templates || templates.length === 0) && (
        <Card>
          <p className="text-sm text-muted">
            Aucune séance pour l&apos;instant. Crée la première !
          </p>
        </Card>
      )}

      <div className="flex flex-col gap-3">
        {(templates ?? []).map((template) => {
          const duration = totalPlannedSeconds(
            buildTimeline(template.template_blocks),
          );
          return (
            <Link key={template.id} href={`/templates/${template.id}`}>
              <Card className="transition-colors hover:bg-surface-hover">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold">{template.name}</h2>
                    <p className="mt-1 text-xs text-muted">
                      {template.template_blocks.length} bloc
                      {template.template_blocks.length > 1 ? "s" : ""} ·{" "}
                      {formatDurationLong(duration)}
                    </p>
                  </div>
                  <span className="text-accent-green">→</span>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
