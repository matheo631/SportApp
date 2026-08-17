export interface ActivityDay {
  date: string;
  minutes: number;
}

export type ActivityGrid = ActivityDay[][];

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Buckets total minutes per day over `weeks` full ISO weeks (Monday..Sunday),
 * oldest week first, for a GitHub-style contribution grid.
 */
export function computeActivityGrid(
  sessions: { started_at: string; total_duration_seconds: number | null }[],
  weeks: number = 12,
  now: Date = new Date(),
): ActivityGrid {
  const today = startOfDay(now);
  const isoDayOffset = (today.getDay() + 6) % 7; // 0 = Monday
  const currentWeekMonday = new Date(today);
  currentWeekMonday.setDate(currentWeekMonday.getDate() - isoDayOffset);

  const firstMonday = new Date(currentWeekMonday);
  firstMonday.setDate(firstMonday.getDate() - (weeks - 1) * 7);

  const minutesByDate = new Map<string, number>();
  for (const session of sessions) {
    const started = new Date(session.started_at);
    if (started < firstMonday) continue;
    const key = startOfDay(started).toISOString().slice(0, 10);
    const minutes = (session.total_duration_seconds ?? 0) / 60;
    minutesByDate.set(key, (minutesByDate.get(key) ?? 0) + minutes);
  }

  const grid: ActivityGrid = [];
  for (let w = 0; w < weeks; w++) {
    const week: ActivityDay[] = [];
    for (let d = 0; d < 7; d++) {
      const day = new Date(firstMonday);
      day.setDate(day.getDate() + w * 7 + d);
      const key = day.toISOString().slice(0, 10);
      week.push({ date: key, minutes: Math.round(minutesByDate.get(key) ?? 0) });
    }
    grid.push(week);
  }
  return grid;
}
