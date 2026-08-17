// Types miroir du schéma Postgres (supabase/schema.sql). Champs en snake_case
// pour correspondre directement aux lignes renvoyées par supabase-js.

export interface Sport {
  id: string;
  user_id: string | null;
  name: string;
  created_at: string;
}

export interface WorkoutTemplate {
  id: string;
  user_id: string;
  sport_id: string | null;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export type WorkMode = "duration" | "reps";

export interface TemplateBlock {
  id: string;
  template_id: string;
  position: number;
  exercise_name: string;
  exercise_slug: string | null;
  rounds: number;
  work_mode: WorkMode;
  work_seconds: number;
  work_reps: number | null;
  rest_between_rounds_seconds: number;
  rest_after_block_seconds: number;
  created_at: string;
}

export type TemplateBlockDraft = Omit<
  TemplateBlock,
  "id" | "template_id" | "created_at"
>;

export interface WorkoutTemplateWithBlocks extends WorkoutTemplate {
  template_blocks: TemplateBlock[];
}

export type SessionStatus = "in_progress" | "completed" | "abandoned";

export interface WorkoutSession {
  id: string;
  user_id: string;
  template_id: string | null;
  template_name_snapshot: string;
  sport_id: string | null;
  started_at: string;
  ended_at: string | null;
  status: SessionStatus;
  planned_duration_seconds: number | null;
  total_duration_seconds: number | null;
  created_at: string;
}

export interface SessionBlockResult {
  id: string;
  session_id: string;
  position: number;
  exercise_name: string;
  rounds_planned: number;
  rounds_completed: number;
  work_mode: WorkMode;
  work_seconds: number;
  work_reps: number | null;
  rest_between_rounds_seconds: number;
  rest_after_block_seconds: number;
  completed: boolean;
  created_at: string;
}

export interface WorkoutSessionWithBlocks extends WorkoutSession {
  session_block_results: SessionBlockResult[];
}

export interface RunRoutePoint {
  lat: number;
  lng: number;
  alt: number | null;
  t: number;
}

export interface RunSession {
  id: string;
  user_id: string;
  sport_id: string | null;
  started_at: string;
  ended_at: string | null;
  status: SessionStatus;
  distance_meters: number;
  duration_seconds: number;
  elevation_gain_meters: number | null;
  route: RunRoutePoint[];
  created_at: string;
}
