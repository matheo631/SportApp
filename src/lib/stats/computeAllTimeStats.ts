export interface AllTimeStatsSession {
  template_name_snapshot: string;
  sport_id: string | null;
  started_at: string;
  status: string;
  total_duration_seconds: number | null;
  session_block_results: { rounds_completed: number }[];
}

export interface BestEffort {
  templateName: string;
  value: number;
}

export interface AllTimeStats {
  totalSessions: number;
  totalMinutes: number;
  avgSessionsPerWeek: number;
  avgMinutesPerWeek: number;
  longestSession: BestEffort | null;
  mostRoundsSession: BestEffort | null;
  topSport: { name: string; sessions: number } | null;
  currentStreakDays: number;
  bestStreakDays: number;
}

const AVERAGE_WINDOW_WEEKS = 8;

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function computeStreaks(dateKeys: Set<string>, now: Date): { current: number; best: number } {
  if (dateKeys.size === 0) return { current: 0, best: 0 };

  const sorted = Array.from(dateKeys).sort();
  let best = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1] + "T00:00:00");
    const curr = new Date(sorted[i] + "T00:00:00");
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86_400_000);
    run = diffDays === 1 ? run + 1 : 1;
    if (run > best) best = run;
  }

  let current = 0;
  const cursor = startOfDay(now);
  // A streak still "counts" if today has no session yet but yesterday does.
  if (!dateKeys.has(cursor.toISOString().slice(0, 10))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (dateKeys.has(cursor.toISOString().slice(0, 10))) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return { current, best };
}

export function computeAllTimeStats(
  sessions: AllTimeStatsSession[],
  sportNamesById: Map<string, string>,
  now: Date = new Date(),
): AllTimeStats {
  const completed = sessions.filter((s) => s.status === "completed");

  let totalMinutes = 0;
  const dateKeys = new Set<string>();
  const sessionsBySport = new Map<string, number>();
  let longestSession: BestEffort | null = null;
  let mostRoundsSession: BestEffort | null = null;

  const windowStart = startOfDay(now);
  windowStart.setDate(windowStart.getDate() - AVERAGE_WINDOW_WEEKS * 7);
  let windowSessions = 0;
  let windowMinutes = 0;

  for (const session of completed) {
    const minutes = (session.total_duration_seconds ?? 0) / 60;
    totalMinutes += minutes;
    dateKeys.add(startOfDay(new Date(session.started_at)).toISOString().slice(0, 10));

    if (session.sport_id) {
      sessionsBySport.set(session.sport_id, (sessionsBySport.get(session.sport_id) ?? 0) + 1);
    }

    if (!longestSession || minutes > longestSession.value) {
      longestSession = { templateName: session.template_name_snapshot, value: Math.round(minutes) };
    }

    const rounds = session.session_block_results.reduce((sum, b) => sum + b.rounds_completed, 0);
    if (!mostRoundsSession || rounds > mostRoundsSession.value) {
      mostRoundsSession = { templateName: session.template_name_snapshot, value: rounds };
    }

    if (new Date(session.started_at) >= windowStart) {
      windowSessions += 1;
      windowMinutes += minutes;
    }
  }

  let topSport: { name: string; sessions: number } | null = null;
  for (const [sportId, count] of sessionsBySport) {
    if (!topSport || count > topSport.sessions) {
      topSport = { name: sportNamesById.get(sportId) ?? "Sport", sessions: count };
    }
  }

  const { current, best } = computeStreaks(dateKeys, now);

  return {
    totalSessions: completed.length,
    totalMinutes: Math.round(totalMinutes),
    avgSessionsPerWeek: Math.round((windowSessions / AVERAGE_WINDOW_WEEKS) * 10) / 10,
    avgMinutesPerWeek: Math.round(windowMinutes / AVERAGE_WINDOW_WEEKS),
    longestSession,
    mostRoundsSession,
    topSport,
    currentStreakDays: current,
    bestStreakDays: best,
  };
}
