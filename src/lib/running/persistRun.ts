import type { SupabaseClient } from "@supabase/supabase-js";
import type { GeoPoint } from "./geo";
import { computeRunStats } from "./computeRunStats";

interface PersistRunParams {
  supabase: SupabaseClient;
  userId: string;
  sportId: string | null;
  startedAt: Date;
  points: GeoPoint[];
  status: "completed" | "abandoned";
}

export async function persistRun({
  supabase,
  userId,
  sportId,
  startedAt,
  points,
  status,
}: PersistRunParams): Promise<string | null> {
  const stats = computeRunStats(points);

  const { data, error } = await supabase
    .from("run_sessions")
    .insert({
      user_id: userId,
      sport_id: sportId,
      started_at: startedAt.toISOString(),
      ended_at: new Date().toISOString(),
      status,
      distance_meters: stats.distanceMeters,
      duration_seconds: stats.durationSeconds,
      elevation_gain_meters: stats.elevationGainMeters,
      route: points,
    })
    .select("id")
    .single();

  if (error || !data) return null;
  return data.id as string;
}
