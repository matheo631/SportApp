import type { EngineSnapshot } from "@/lib/timer/types";
import type { TemplateBlock } from "@/lib/types/domain";
import { findLibraryExercise } from "@/lib/exercises/calisthenicsLibrary";
import { formatMs } from "@/lib/utils/formatTime";

const PHASE_LABEL: Record<string, string> = {
  prepare: "PRÉPARATION",
  work: "TRAVAIL",
  rest_between_rounds: "REPOS",
  rest_after_block: "REPOS",
};

const PHASE_COLOR: Record<string, string> = {
  prepare: "text-accent-orange",
  work: "text-accent-green",
  rest_between_rounds: "text-accent-orange",
  rest_after_block: "text-accent-orange",
};

export function PhaseDisplay({
  snapshot,
  blocks,
}: {
  snapshot: EngineSnapshot;
  blocks: TemplateBlock[];
}) {
  const phase = snapshot.currentPhase;

  if (!phase) {
    return (
      <div className="flex flex-col items-center gap-2 py-16 text-center">
        <span className="text-2xl font-bold text-accent-green">
          Séance terminée
        </span>
      </div>
    );
  }

  const totalBlocks =
    new Set(snapshot.timeline.map((p) => p.blockIndex)).size || 1;

  const showGif = phase.type === "prepare" || phase.type === "work";
  const slug = blocks[phase.blockIndex]?.exercise_slug ?? null;
  const libraryExercise = showGif && slug ? findLibraryExercise(slug) : null;
  // Only on the first round of a block (or the prepare countdown before it)
  // — a reminder of how to position yourself, not repeated every round.
  const showHowTo =
    libraryExercise && (phase.type === "prepare" || phase.round === 1);

  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      {libraryExercise && (
        <img
          src={libraryExercise.gifUrl}
          alt={libraryExercise.nameFr}
          className="h-32 w-32 rounded-xl object-cover"
        />
      )}
      <span
        className={`text-sm font-bold tracking-[0.3em] ${PHASE_COLOR[phase.type]}`}
      >
        {PHASE_LABEL[phase.type]}
      </span>
      {phase.mode === "reps" ? (
        <span className="flex flex-col items-center">
          <span className="text-6xl font-black tabular-nums tracking-tight sm:text-7xl">
            {phase.reps}
          </span>
          <span className="text-sm font-bold tracking-[0.2em] text-muted">
            RÉPÉTITIONS
          </span>
        </span>
      ) : (
        <span className="text-6xl font-black tabular-nums tracking-tight sm:text-7xl">
          {formatMs(snapshot.remainingMs)}
        </span>
      )}
      <span className="text-lg font-medium text-foreground">
        {phase.exerciseName}
      </span>
      <span className="text-sm text-muted">
        Round {phase.round}/{phase.totalRounds} · Bloc {phase.blockIndex + 1}/
        {totalBlocks}
      </span>
      {showHowTo && (
        <p className="max-w-xs text-xs text-muted">{libraryExercise.howTo}</p>
      )}
    </div>
  );
}
