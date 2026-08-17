import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { RunFeedCard } from "@/components/running/RunFeedCard";
import type { RunSession } from "@/lib/types/domain";

export default async function RunGpsListPage() {
  const supabase = await createClient();
  const { data: runs } = (await supabase
    .from("run_sessions")
    .select("*")
    .order("started_at", { ascending: false })
    .limit(50)) as { data: RunSession[] | null };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Course à pied</h1>
          <p className="mt-1 text-sm text-muted">Tes sorties GPS.</p>
        </div>
        <Link href="/run-gps/new">
          <Button>+ Nouvelle course</Button>
        </Link>
      </div>

      {(!runs || runs.length === 0) && (
        <Card>
          <p className="text-sm text-muted">
            Aucune sortie enregistrée pour l&apos;instant.
          </p>
        </Card>
      )}

      <div className="flex flex-col gap-3">
        {(runs ?? []).map((run) => (
          <RunFeedCard key={run.id} run={run} />
        ))}
      </div>
    </div>
  );
}
