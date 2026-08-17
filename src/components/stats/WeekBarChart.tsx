import type { DayMinutes } from "@/lib/stats/computeStats";

export function WeekBarChart({ days }: { days: DayMinutes[] }) {
  const max = Math.max(1, ...days.map((d) => d.minutes));

  return (
    <div className="flex items-end justify-between gap-2">
      {days.map((day) => {
        const heightPct = Math.max(
          (day.minutes / max) * 100,
          day.minutes > 0 ? 6 : 2,
        );
        return (
          <div
            key={day.date}
            className="flex flex-1 flex-col items-center gap-1"
          >
            <span className="text-[10px] font-medium text-muted">
              {day.minutes}
            </span>
            <div className="flex h-20 w-full items-end justify-center">
              <div
                className="w-full max-w-6 rounded-t-md bg-accent-green transition-[height] duration-300"
                style={{ height: `${heightPct}%` }}
              />
            </div>
            <span className="text-xs text-muted">{day.label}</span>
          </div>
        );
      })}
    </div>
  );
}
