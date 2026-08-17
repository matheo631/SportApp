import type { WorkMode } from "@/lib/types/domain";

export interface DefaultTemplateBlock {
  exercise_name: string;
  exercise_slug: string | null;
  rounds: number;
  work_mode: WorkMode;
  work_seconds: number;
  work_reps: number | null;
  rest_between_rounds_seconds: number;
  rest_after_block_seconds: number;
}

export interface DefaultTemplate {
  name: string;
  description: string;
  sportName: string;
  blocks: DefaultTemplateBlock[];
}

// Séances d'exemple données à tout compte sans aucun template (voir
// seedDefaultTemplates.ts) — pour qu'un nouvel utilisateur ait tout de suite
// quelque chose à lancer plutôt qu'un écran vide.
export const DEFAULT_TEMPLATES: DefaultTemplate[] = [
  {
    name: "Corde à sauter — Tabata débutant",
    description:
      "Séance d'exemple pour découvrir l'app : format Tabata classique.",
    sportName: "Corde à sauter",
    blocks: [
      {
        exercise_name: "Corde à sauter",
        exercise_slug: "jump-rope",
        rounds: 8,
        work_mode: "duration",
        work_seconds: 20,
        work_reps: null,
        rest_between_rounds_seconds: 10,
        rest_after_block_seconds: 0,
      },
    ],
  },
  {
    name: "Callisthénie — Circuit débutant",
    description:
      "Séance d'exemple pour découvrir l'app : un petit circuit au poids du corps.",
    sportName: "Callisthénie",
    blocks: [
      {
        exercise_name: "Pompes prise serrée (genoux)",
        exercise_slug: "close-grip-push-up-on-knees",
        rounds: 3,
        work_mode: "reps",
        work_seconds: 1,
        work_reps: 8,
        rest_between_rounds_seconds: 30,
        rest_after_block_seconds: 30,
      },
      {
        exercise_name: "Fentes avant",
        exercise_slug: "forward-lunge-male",
        rounds: 3,
        work_mode: "reps",
        work_seconds: 1,
        work_reps: 10,
        rest_between_rounds_seconds: 30,
        rest_after_block_seconds: 30,
      },
      {
        exercise_name: "Crunch au sol",
        exercise_slug: "crunch-floor",
        rounds: 3,
        work_mode: "reps",
        work_seconds: 1,
        work_reps: 15,
        rest_between_rounds_seconds: 30,
        rest_after_block_seconds: 0,
      },
    ],
  },
];
