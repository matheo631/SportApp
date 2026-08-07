import type { WorkoutSession } from "@/lib/types/domain";

export interface DayMinutes {
  date: string;
  label: string;
  minutes: number;
}

export interface StatsSummary {
  weekSessions: number;
  weekMinutes: number;
  monthSessions: number;
  monthMinutes: number;
  last7Days: DayMinutes[];
}

const DAY_LABELS = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function computeStats(
  sessions: WorkoutSession[],
  now: Date = new Date(),
): StatsSummary {
  const startOfWeek = startOfDay(now);
  const isoDayOffset = (startOfWeek.getDay() + 6) % 7; // 0 = Monday
  startOfWeek.setDate(startOfWeek.getDate() - isoDayOffset);

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const last7Start = startOfDay(now);
  last7Start.setDate(last7Start.getDate() - 6);

  let weekSessions = 0;
  let weekMinutes = 0;
  let monthSessions = 0;
  let monthMinutes = 0;
  const minutesByDate = new Map<string, number>();

  for (const session of sessions) {
    const started = new Date(session.started_at);
    const minutes = (session.total_duration_seconds ?? 0) / 60;

    if (started >= startOfWeek) {
      weekSessions += 1;
      weekMinutes += minutes;
    }
    if (started >= startOfMonth) {
      monthSessions += 1;
      monthMinutes += minutes;
    }
    if (started >= last7Start) {
      const key = startOfDay(started).toISOString().slice(0, 10);
      minutesByDate.set(key, (minutesByDate.get(key) ?? 0) + minutes);
    }
  }

  const last7Days: DayMinutes[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = startOfDay(now);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    last7Days.push({
      date: key,
      label: DAY_LABELS[d.getDay()],
      minutes: Math.round(minutesByDate.get(key) ?? 0),
    });
  }

  return {
    weekSessions,
    weekMinutes: Math.round(weekMinutes),
    monthSessions,
    monthMinutes: Math.round(monthMinutes),
    last7Days,
  };
}
